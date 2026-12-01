# Phase 18.4.2.2 — Security Test Matrix (Section 2.4 & Hardening)

**Status:** **PASS** (All 14 mandatory negative tests + hardening tests executed via real HTTP requests and Playwright browser)

| # | Attack-Surface / Security Requirement | Backend Test (`pytest`) | Browser E2E (`Playwright`) | Status |
|---|---|---|---|---|
| 1 | Browser login cannot retrieve raw JWTs | `test_01_browser_login_cannot_retrieve_raw_jwts` | `loginHasNoRawJwt` (`200`, no `access`/`refresh`) | **PASS** |
| 2 | Browser registration cannot retrieve raw JWTs | `test_02_browser_registration_cannot_retrieve_raw_jwts` | `registerHasNoRawJwt` (`201`, no `eyJ`) | **PASS** |
| 3 | Cookie refresh cannot accept raw JSON refresh token | `test_03_cookie_refresh_rejects_raw_json_refresh_token` (`400`) | `browserJwtProbe.bodyRefreshStatus === 400` | **PASS** |
| 4 | Removed/disabled token endpoints cannot issue JWTs | `test_04_and_05_removed_token_endpoints_and_no_alternate_issuance` (`404`) | `browserJwtProbe.tokenStatus === 404`, `tokenRefreshStatus === 404` | **PASS** |
| 5 | No alternate endpoint provides raw JWT issuance | `test_04_and_05_removed_token_endpoints_and_no_alternate_issuance` | `git grep` + URL audit | **PASS** |
| 6 | Authentication cookies are `HttpOnly` | `test_06_and_07_cookies_are_httponly_and_secure_in_production` | `docCookieHasAccess === false`, `anonCookieHttpOnly === true` | **PASS** |
| 7 | Production cookies are `Secure` (`DEBUG=False`) | `test_06_and_07_cookies_are_httponly_and_secure_in_production` | `config.settings.test` (`DEBUG=False`) | **PASS** |
| 8 | Unsafe cookie-authenticated requests without CSRF fail | `test_08_09_10_csrf_enforcement_on_unsafe_cookie_requests` (`403`) | `csrfMissingStatus === 403` | **PASS** |
| 9 | Invalid CSRF fails | `test_08_09_10_csrf_enforcement_on_unsafe_cookie_requests` (`403`) | `csrfInvalidStatus === 403` | **PASS** |
| 10 | Valid CSRF succeeds | `test_08_09_10_csrf_enforcement_on_unsafe_cookie_requests` (`200`) | `refreshStatus === 200`, `logoutStatus === 200` | **PASS** |
| 11 | Logout invalidates authentication session | `test_11_12_14_logout_rotation_and_expired_or_revoked_reuse` (`401`) | `postLogoutMeStatus === 401` | **PASS** |
| 12 | Refresh rotation & revocation behave correctly | `test_11_12_14_logout_rotation_and_expired_or_revoked_reuse` (`401` replay) | `refreshStatus === 200`, `refreshHasNoRawJwt === true` | **PASS** |
| 13 | Credential conflicts do not cause identity switching | `test_13_credential_conflicts_and_no_fallback` (`401`) | `bearerRejectStatus === 401` | **PASS** |
| 14 | Expired/revoked credentials cannot be reused | `test_11_12_14_logout_rotation_and_expired_or_revoked_reuse` (`401`) | `postLogoutMeStatus === 401` | **PASS** |
| 15 | Account deletion clears cookies & blacklists tokens | `test_account_deletion_clears_cookies_and_blacklists_refresh` (`200` -> `401`) | `accountDeletionStatus === 200` | **PASS** |
| 16 | Contact/Inquiry admin endpoints enforce auth & role | `test_contact_and_inquiry_admin_endpoints_reject_anonymous_and_customer` (`401`/`403`) | — | **PASS** |
