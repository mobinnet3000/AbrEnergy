# Phase 18.4.2.1 — Account Deletion Privacy Audit

**Classification:** **DEFERRED** (Owned records: **PASS**; Unlinked `ContactRequest`/`ProjectInquiry` retention: **DEFERRED**)  
**Scope:** Read-only audit of `delete_user_account_and_anonymize` (`AbrEnergy/apps/users/privacy.py`), `ProfileView.destroy` and `UserDetailView.perform_destroy` (`AbrEnergy/apps/users/api/v1/views/auth.py`), and `ActivityLog` anonymization.

---

## 1. What Happens on Account Deletion

When a user deletes their own account via `DELETE /api/v1/users/me/` (`ProfileView.destroy`, `AbrEnergy/apps/users/api/v1/views/auth.py:270-291`, requiring password confirmation if `has_usable_password()` and enforcing `check_last_super_admin_violation`) or an admin deletes a user via `UserDetailView.perform_destroy` (`views/auth.py:352-367`), `delete_user_account_and_anonymize(user)` (`AbrEnergy/apps/users/privacy.py:25-96`) executes atomically:

1. **`EnergyCardShareToken`:** Active tokens for the user's cards are revoked (`is_active=False, revoked_at=now`) (lines 40-42).
2. **`EnergyCard`:** Scrubbed and detached (`user=None`, `session_id=None`, `display_name=""`, `phone_number=""`, `phone_verified=False`, `phone_consent=False`, `sharing_consent=False`, `is_public=False`, `revoked_consent_at=now`) (lines 44-54).
3. **`CalculationHistory`:** Detached (`user=None`, `session_id=None`) (lines 56-59).
4. **`ActivityLog`:** Entries matching `Q(user=user) | Q(model_name="User", object_id=user_id_str) | Q(model_name="User", object_id=user_email)` are anonymized (`user=None`, `object_id` replaced if equal to `user_email`, `object_repr="[deleted-user]"`, `ip_address=None`, `user_agent=""`, and `PII_KEYS = {"email", "full_name", "phone_number", "phone", "ip_address"}` redacted to `"[redacted]"` in `changes`) (lines 13-22, 61-75).
5. **`OutstandingToken` / `BlacklistedToken`:** All outstanding JWT refresh tokens for `user` are blacklisted before `user.delete()` (lines 78-86).
6. **`User`:** Deleted (`user.delete()`, line 88), cascading `UserProgress`, `UserAchievement`, and `Notification`.
7. **Cookies:** `ProfileView.destroy` clears auth cookies and anonymous session cookie (`views/auth.py:288-290`).

---

## 2. Residual Privacy Gaps & Deferral Rationale

- **Owned Records (`PASS`):** All records with a direct `User` FK (`User`, `EnergyCard`, `CalculationHistory`, `ActivityLog`, `OutstandingToken`, `UserProgress`, `UserAchievement`, `Notification`) are properly deleted, detached, anonymized, or blacklisted.
- **`ContactRequest` and `ProjectInquiry` (`DEFERRED`):**
  - Neither model has a `submitted_by` FK, so records submitted by the user before deletion remain in the database with `full_name`/`name`, `email`, `phone`, and `message` intact.
  - Phase 18.4.2 correctly avoided heuristic deletion/anonymization by `email` or `phone` match, as that could destroy third-party or legitimate business records.
  - However, because there is no `submitted_by` FK, no CRM retention TTL, and no independent erasure workflow, personal data in `ContactRequest` and `ProjectInquiry` persists indefinitely after account deletion.
  - Resolving this requires a product/legal owner decision on retention periods, `submitted_by` tracking for authenticated submissions, and business-record vs. PII anonymization rules.
