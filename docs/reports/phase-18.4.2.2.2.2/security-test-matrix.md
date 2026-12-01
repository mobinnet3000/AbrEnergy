# Security Test Matrix — Phase 18.4.2.2.2.2

| # | Scenario | Layer | Test Reference | Expected | Observed |
| --- | --- | --- | --- | --- | --- |
| 1 | Login without CSRF | Backend + Playwright | `test_01_07_09`, `loginNoCsrf` | `403`, no cookies | `403`, no cookies |
| 2 | Register without CSRF | Backend + Playwright | `test_04_08_09`, `regNoCsrf` | `403`, no user/cookies | `403`, no user/cookies |
| 3 | Login rotates CSRF secret; old CSRF rejected, new CSRF succeeds | Backend + Playwright | `test_03_10`, `stolenACtx` | `post_secret != pre_secret`, old `403`, new `200` | `PASS` |
| 4 | Register rotates CSRF secret; old CSRF rejected, new CSRF succeeds | Backend + Playwright | `test_06_10`, `regCtx` | `post_secret != pre_secret`, old `403`, new `200` | `PASS` |
| 5 | Failed login does not issue cookies or rotate CSRF secret | Backend | `test_failed_login_does_not_issue_cookies_or_rotate_csrf_secret` | `401`, no cookies, same secret | `PASS` |
| 6 | CSRF fetch works after logout & expired/revoked access token | Backend + Playwright | `test_03_10`, `stolenACtx` | `200` | `PASS` |
| 7 | Register enforces `AUTH_PASSWORD_VALIDATORS` (`short1!`, `password`, `12345678`) | Backend | `test_register_enforces_django_password_validators` | `400`, no user created | `PASS` |
| 8 | ChangePassword enforces `AUTH_PASSWORD_VALIDATORS` without rotating `token_version` | Backend | `test_change_password_enforces_validators_without_rotating_version` | `400`, `token_version == 1` | `PASS` |
| 9 | ChangePassword rejects wrong `old_password` without rotating `token_version` | Backend | `test_change_password_wrong_old_password_rejected_without_rotating_version` | `400`, `token_version == 1` | `PASS` |
| 10 | Password reset stub returns `501` (`not_implemented`), no DB mutation | Backend + Playwright | `test_password_reset_stub_returns_501_...`, `/fa/forgot-password` | `501`, `token_version == 1`, UI unavailable notice | `PASS` |
| 11 | UI password change via `authApi.changePassword` clears auth & redirects to `/fa/login` | Playwright + Vitest | `phase-18-4-2-2-2-security-e2e.spec.ts`, `auth-store.test.ts` | `200`, redirect `/fa/login` | `PASS` |
| 12 | User A password change revokes User A's stolen Access & Refresh (`401`), User B stays `200` | Backend + Playwright | `test_16_17_...`, `userBCtx` in Playwright | User A stolen `401`, User B `200` | `PASS` |
| 13 | Concurrent refresh vs password change on PostgreSQL | Backend (PostgreSQL) | `test_22_concurrent_refresh_and_password_change_cannot_survive` | Raced tokens `401` | `PASS` |
| 14 | HttpOnly cookies & zero JWT in `localStorage`/`document.cookie`/JSON | Backend + Playwright | `test_03_10`, `test_06_10`, `authCtx.cookies()`, `jsExposure` | `httpOnly: true`, no `eyJ` | `PASS` |
