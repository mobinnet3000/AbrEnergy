# Phase 18.4 — Account Deletion & Data Cleanup Audit

## 1. Implementation Reviewed
- **Endpoint:** `DELETE /api/v1/users/me/` (`ProfileView.destroy` in `AbrEnergy/apps/users/api/v1/views/auth.py`)
- **Service:** `delete_user_account_and_anonymize(user)` in `AbrEnergy/apps/users/privacy.py`

## 2. Mandatory Checklist Verification

| Check | Status | Implementation / Evidence |
|---|---|---|
| Password confirmation required | **PASS** | `user.check_password(password)` required when `user.has_usable_password()`; returns `400` on missing/invalid password |
| Last Super Admin protection | **PASS** | `check_last_super_admin_violation(user, is_deletion=True)` with `select_for_update()` inside `transaction.atomic()` |
| Refresh Tokens invalidated | **PASS** | `OutstandingToken.objects.filter(user=user)` explicitly added to `BlacklistedToken` before `user.delete()`; `TokenRefreshSerializer` also rejects deleted user (`401`) |
| Access & Refresh & Anon cookies cleared | **PASS** | `_clear_auth_cookies(response)` + `clear_anonymous_session_cookie(response)` |
| Share Tokens revoked | **PASS** | `EnergyCardShareToken.objects.filter(card_id__in=card_ids, is_active=True).update(is_active=False, revoked_at=now)` |
| EnergyCard PII scrubbed | **PASS** | `user=None, session_id=None, display_name="", phone_number="", phone_verified=False, phone_consent=False, sharing_consent=False, is_public=False, revoked_consent_at=now` |
| CalculationHistory detached | **PASS** | `user=None, session_id=None` (engineering record retained anonymously without PII) |
| UserProgress & UserAchievement & Notification | **PASS** | Deleted via `on_delete=CASCADE` when `user.delete()` executes |
| ActivityLog anonymized | **PASS** | `user=None, object_repr="[deleted-user]", ip_address=None, user_agent="", changes=_scrub_changes(...)` |
| No `PROTECT` Foreign Keys | **PASS** | Audited all `users.User` FKs across `apps/`: all are `SET_NULL` or `CASCADE` |
| Atomic Transaction & Rollback | **PASS** | Wrapped in `@transaction.atomic`; tested simulated failure mid-deletion (`User.delete` raises `RuntimeError`) — all changes rolled back cleanly |

## 3. Post-Deletion Security Questions
1. **Is the previous Refresh Token usable?** **No** — explicitly blacklisted in `BlacklistedToken` and `user.delete()` causes `User.DoesNotExist` (`401`).
2. **Is the previous Access Token still valid?** **No** — `CookieJWTAuthentication.get_user(validated_token)` queries `User` in DB and raises `401` (`User not found`) immediately after `user.delete()`.
3. **Can a new or old anonymous session access the deleted user's data?** **No** — `EnergyCard.session_id` and `CalculationHistory.session_id` are set to `None`, and `abarenergy_anon_session` cookie is cleared.
4. **Is the public Energy Card link revoked?** **Yes** — `is_public=False`, `sharing_consent=False`, and all `EnergyCardShareToken`s have `is_active=False`, returning `404`.
5. **Does any PII remain in `ActivityLog`?** **No** — `ip_address=None`, `user_agent=""`, `object_repr="[deleted-user]"`, and `PII_KEYS` (`email`, `full_name`, `phone_number`, `phone`, `ip_address`) are `[redacted]`.
6. **Retention Policy:** Still requires Product Owner approval; no unapproved automatic retention period was enabled.
