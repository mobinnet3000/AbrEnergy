# Phase 18.4.2.2.2 — Security Test Matrix

| # | Requirement | Test File & Method | Result |
|---|---|---|---|
| 1 | Login without CSRF -> rejected (`403`) | `test_phase18_4_2_2_2_auth_hardening.py::test_01_07_09_login_without_csrf_rejected_no_cookies_no_session` & Playwright `loginNoCsrf` | **PASS** |
| 2 | Login with invalid/mismatched CSRF -> rejected (`403`) | `test_phase18_4_2_2_2_auth_hardening.py::test_02_07_09_login_with_invalid_or_mismatched_csrf_rejected` | **PASS** |
| 3 | Login with valid CSRF -> succeeds (`200`) | `test_phase18_4_2_2_2_auth_hardening.py::test_03_10_login_with_valid_csrf_succeeds_without_raw_jwts` & Playwright `uiLogin` | **PASS** |
| 4 | Registration without CSRF -> rejected (`403`) | `test_phase18_4_2_2_2_auth_hardening.py::test_04_08_09_registration_without_csrf_rejected_no_user_created` & Playwright `regNoCsrf` | **PASS** |
| 5 | Registration with invalid CSRF -> rejected (`403`) | `test_phase18_4_2_2_2_auth_hardening.py::test_05_08_09_registration_with_invalid_csrf_rejected_no_user_created` | **PASS** |
| 6 | Registration with valid CSRF -> succeeds (`201`) | `test_phase18_4_2_2_2_auth_hardening.py::test_06_10_registration_with_valid_csrf_succeeds_without_raw_jwts` & Playwright `regValid` | **PASS** |
| 7 | Failed login CSRF creates no authenticated cookies | `test_01_07_09_...`, `test_02_07_09_...`, Playwright `loginNoCsrfCookies` | **PASS** |
| 8 | Failed registration CSRF creates no user | `test_04_08_09_...`, `test_05_08_09_...` | **PASS** |
| 9 | Failed CSRF does not rotate/preserve unsafe auth session | `test_01_07_09_...`, `test_04_08_09_...` | **PASS** |
| 10 | Login and registration do not return raw JWTs | `test_03_10_...`, `test_06_10_...`, `test_phase18_4_2_2_auth_security.py::test_01/test_02`, Playwright `jsExposure` | **PASS** |
| 11–13, 15 | Attacker/stale anonymous session cannot become victim session; login revokes & clears `AnonymousSession` | `test_11_12_13_15_login_revokes_anonymous_session_and_preserves_isolation` | **PASS** |
| 14–15 | Registration revokes & clears `AnonymousSession`; ownership isolation intact | `test_14_15_registration_revokes_anonymous_session_and_isolates_records` | **PASS** |
| 16 | Password change revokes every outstanding refresh token for user | `test_16_17_18_19_20_21_23_password_change_revokes_all_sessions_and_preserves_other_users` | **PASS** |
| 17, 20 | Password change invalidates previously issued access tokens (`401`) | `test_16_17_18_19_20_21_23_...` & Playwright `stolenMeAfter` | **PASS** |
| 18 | New login creates credentials that work normally | `test_16_17_18_19_20_21_23_...` & Playwright re-auth | **PASS** |
| 19 | Refresh with old token fails (`401`) | `test_16_17_18_19_20_21_23_...` & Playwright `stolenRefreshAfter` | **PASS** |
| 21 | Other users' tokens remain valid (`200`) | `test_16_17_18_19_20_21_23_...` | **PASS** |
| 22 | Concurrent refresh/password-change cannot restore old session | `test_22_concurrent_refresh_and_password_change_cannot_survive` | **PASS** |
| 23 | Cookies cleared after successful password change | `test_16_17_18_19_20_21_23_...` | **PASS** |
| 24 | Frontend becomes unauthenticated after password change | `auth-store.test.ts` (`clearAuth`, `authApi.changePassword`) & Playwright `/fa/dashboard` -> `/fa/login` | **PASS** |
| 25–27 | Password reset audit (stub only; no password change/reset confirm exists) | `test_password_reset_stub_does_not_alter_password_or_version` | **PASS (Stub Verified)** |
