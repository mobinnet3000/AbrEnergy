# Phase 18.4.2.2 — Account Deletion & Privacy Audit

**Status:** **PASS** (Owned records & session revocation) / **DEFERRED** (Unlinked `ContactRequest`/`ProjectInquiry` retention policy)

---

## 1. Account Deletion Transaction Audit (`AbrEnergy/apps/users/privacy.py` & `views/auth.py`)

When `DELETE /api/v1/users/me/` (`ProfileView.destroy`, throttled by `AuthUserRateThrottle`) or `DELETE /api/v1/admin/users/<pk>/` (`UserDetailView.perform_destroy`) executes:
1. **Password & Last-Super-Admin Guards:** `ProfileView.destroy` requires valid password confirmation for users with a usable password and enforces `check_last_super_admin_violation` inside `transaction.atomic()`.
2. **Energy Cards & Share Tokens:** Active `EnergyCardShareToken`s are revoked (`is_active=False, revoked_at=now`); `EnergyCard` PII (`display_name`, `phone_number`, consents, `is_public`) is scrubbed and detached (`user=None, session_id=None`).
3. **Calculation History:** Detached (`user=None, session_id=None`).
4. **ActivityLog:** Matching entries are anonymized (`user=None`, `object_repr="[deleted-user]"`, `ip_address=None`, `user_agent=""`, and `PII_KEYS` redacted in `changes`).
5. **JWT Refresh Tokens:** All `OutstandingToken` records for the user are added to `BlacklistedToken` before `user.delete()`.
6. **User Cascade:** `user.delete()` cascades `UserProgress`, `UserAchievement`, and `Notification`.
7. **Cookie Clearing:** `ProfileView.destroy` clears `abarenergy_access_token`, `abarenergy_refresh_token`, and `abarenergy_anon_session`.

## 2. Verification
- `test_account_deletion_clears_cookies_and_blacklists_refresh` (`test_phase18_4_2_2_auth_security.py`): Verified all 3 cookies are cleared and replaying the deleted user's refresh cookie returns `401`.
- `test_phase18_4_security_auth_audit.py`: Verified atomic rollback on simulated mid-transaction failure and last-super-admin protection.
- `test_phase18_4_2_hardening_and_isolation.py`: Verified `ContactRequest` and `ProjectInquiry` are not destroyed by heuristic email/phone matching.
