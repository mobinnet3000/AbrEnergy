# Phase 18.4.2.2.1 — Account Deletion & PII Audit

**Audit Type:** Independent Read-Only Security Acceptance Audit  
**Inspected Files:**
- `AbrEnergy/apps/users/api/v1/views/auth.py` (`ProfileView.destroy`, `UserDetailView.perform_destroy`, `check_last_super_admin_violation`)
- `AbrEnergy/apps/users/privacy.py` (`delete_user_account_and_anonymize`)
- `AbrEnergy/apps/contacts/models.py` (`ContactRequest`, `ProjectInquiry`)
- `AbrEnergy/apps/calculator/models.py` (`EnergyCard`, `CalculationHistory`, `UserProgress`, `UserAchievement`, `AnonymousSession`)

---

## 1. Account Deletion Flow & Safeguards

1. **Password Confirmation & Rate Limiting:** `ProfileView.destroy` (`DELETE /api/v1/users/me/`) is protected by `IsAuthenticated`, `AuthUserRateThrottle`, and `CookieJWTAuthentication` (with CSRF enforcement). If `user.has_usable_password()`, valid `password` confirmation is required (`400` otherwise).
2. **Last Super-Admin Guard:** Both self-deletion (`ProfileView.destroy`) and admin deletion (`UserDetailView.perform_destroy`) execute `check_last_super_admin_violation(user, is_deletion=True)` using `select_for_update()` inside `transaction.atomic()`.
3. **Atomic Anonymization (`privacy.py::delete_user_account_and_anonymize`):**
   - `EnergyCardShareToken`: All active tokens for the user's cards are revoked (`is_active=False, revoked_at=now`).
   - `EnergyCard`: `user=None, session_id=None, display_name="", phone_number="", phone_verified=False, phone_consent=False, sharing_consent=False, is_public=False, revoked_consent_at=now`.
   - `CalculationHistory`: Detached (`user=None, session_id=None`), preserving anonymized statistical records without PII.
   - `ActivityLog`: Matches `user=user`, `object_id=str(user.id)`, or `object_id=user.email`; sets `user=None`, `object_repr="[deleted-user]"`, `ip_address=None`, `user_agent=""`, and redacts `email`, `full_name`, `phone_number`, `phone`, `ip_address` in `changes` via `_scrub_changes()`.
   - `OutstandingToken` & `BlacklistedToken`: Iterates `OutstandingToken.objects.filter(user=user)` and creates `BlacklistedToken` entries before deleting the `User`.
   - `User` deletion: `user.delete()` cascades `UserProgress`, `UserAchievement`, and `Notification` records.
   - `AnonymousSession`: Not linked to authenticated `User` (`get_valid_anonymous_session` returns `None` for authenticated users); `ProfileView.destroy` also explicitly calls `clear_anonymous_session_cookie(response)` alongside `_clear_auth_cookies(response)`.

---

## 2. Residual PII & Deferred Retention Policy

- **ContactRequest & ProjectInquiry (`DEFERRED`):**
  - Neither model has a `submitted_by` foreign key to `users.User` (only `assigned_to` / `assigned_admin` with `on_delete=SET_NULL`).
  - Matching and deleting by email/phone string would be ambiguous and risky without explicit ownership.
  - Per audit policy, `ContactRequest` and `ProjectInquiry` retention remains **DEFERRED** until an explicit business/legal retention policy is approved.
- **Note on `ActivityLog` for `ContactRequest`:** `ContactCreateView.perform_create` logs `object_repr=instance.full_name` and `changes={"email": instance.email, ...}` for contact submissions (not linked to `users.User`). This is governed by the same deferred `ContactRequest` retention policy.
