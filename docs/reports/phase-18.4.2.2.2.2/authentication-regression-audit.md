# Authentication Regression Audit — Phase 18.4.2.2.2.2

All prior security controls were re-verified after the Phase 18.4.2.2.2.2 changes:

| Control | Status | Verification Evidence |
| --- | --- | --- |
| `CookieJWTAuthentication` (HttpOnly cookie only, rejects `Authorization: Bearer`) | `PASS` | `test_13_credential_conflicts_and_no_fallback`, `test_removed_bearer_endpoints_and_header_rejected` |
| `token_version` Validation | `PASS` | `test_16_17_18_19_20_21_23_password_change_revokes_all_sessions_and_preserves_other_users` |
| Refresh Token Rotation & Reuse Detection | `PASS` | `test_11_12_14_logout_rotation_and_expired_or_revoked_reuse`, `test_cookie_login_csrf_refresh_rotation_and_logout` |
| `BlacklistedToken` & `OutstandingToken` Revocation | `PASS` | `test_16_17_18_19_20_21_23_...`, `test_22_concurrent_refresh_and_password_change_cannot_survive` |
| `AnonymousSession` Revocation & Isolation | `PASS` | `test_11_12_13_15_login_revokes_anonymous_session_and_preserves_isolation`, `test_14_15_registration_revokes_anonymous_session_and_isolates_records` |
| Login / Register CSRF Enforcement & Secret Rotation | `PASS` | `test_01_07_09`, `test_03_10`, `test_04_08_09`, `test_06_10`, Playwright E2E |
| Account Deletion & PII Anonymization | `PASS` | `test_account_deletion_clears_cookies_and_blacklists_refresh`, Playwright `accountDeletionStatus: 200` |
| Rate Limits (`AuthAnonRateThrottle`, `AuthUserRateThrottle`, etc.) | `PASS` | `test_authenticated_and_anonymous_rate_limiting_enforced` |
| Calculation History, Energy Card & Gamification Ownership | `PASS` | `test_phase18_3_security_privacy_env.py`, `test_phase18_4_security_auth_audit.py` |
| Authorization & RBAC | `PASS` | `test_contact_and_inquiry_admin_endpoints_reject_anonymous_and_customer`, `test_phase12_37_rbac_consistency` |
| No raw JWTs in JSON or `localStorage`/`sessionStorage` | `PASS` | `test_01_browser_login_...`, `test_02_browser_registration_...`, Playwright `jsExposure` |
| `ContactRequest` & `ProjectInquiry` retention policy | `DEFERRED` | Untouched per project owner policy |
