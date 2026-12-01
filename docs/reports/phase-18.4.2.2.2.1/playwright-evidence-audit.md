# Playwright E2E Evidence Audit (Phase 18.4.2.2.2.1)

## 1. Files & Artifacts Inspected
- `abr-energy-frontend/e2e/phase-18-4-2-2-2-security-e2e.spec.ts`
- `abr-energy-frontend/e2e/playwright.phase18.4.2.2.2.config.ts`
- `docs/reports/phase-18.4.2.2.2/evidence/playwright-e2e.log`
- `docs/reports/phase-18.4.2.2.2/evidence/e2e-sanitized-evidence.json`
- `docs/reports/phase-18.4.2.2.2/evidence/e2e-login-dashboard.png`
- `docs/reports/phase-18.4.2.2.2/evidence/e2e-post-password-change-unauthenticated.png`
- `docs/reports/phase-18.4.2.2.2/evidence/e2e-post-reauth-calculator-card.png`
- `docs/reports/phase-18.4.2.2.2/evidence/postgres-isolation-proof.txt`

## 2. Isolation Verification
- `postgres-isolation-proof.txt` shows `SETTINGS_MODULE: config.settings.test`, `CONFIGURED_DB_NAME: abrenv_e2e_test`, `PG_CURRENT_DATABASE: abrenv_e2e_test`, `USER_COUNT_IN_TEST_DB: 0`.
- `playwright.phase18.4.2.2.2.config.ts:19-28` uses `baseURL: 'http://localhost:3001'` and `reuseExistingServer: false` (`npx next start -p 3001`), with `API_BASE = 'http://localhost:8001/api/v1'`.
- `playwright-e2e.log` confirms `1 passed (8.7s)`, `EXIT_CODE=0`.

## 3. Scenario-by-Scenario Assertion Audit

| # | Required Browser Scenario | Status | Actual Playwright Assertion & Line | Audit Notes |
| --- | --- | --- | --- | --- |
| 1 | Login without CSRF rejected (403) | `PASS` | `spec.ts:67-73` (`expect(loginNoCsrf.status()).toBe(403)`) | Also asserts no auth cookies set in `authCtx`. |
| 2 | Register without CSRF rejected (403) | `PASS` | `spec.ts:25-33` (`expect(regNoCsrf.status()).toBe(403)`) | Uses `regCtx.request.post` without `X-CSRFToken`. |
| 3 | Successful Login issues HttpOnly cookies | `PASS` | `spec.ts:84-97` | UI login returns 200; `authCtx.cookies()` contains `abarenergy_access_token` and `abarenergy_refresh_token`. |
| 4 | Browser Context cookies have `httpOnly=true` | `PASS` | `spec.ts:96-97` | `expect(accessCookie?.httpOnly).toBe(true)`, `expect(refreshCookie?.httpOnly).toBe(true)`. |
| 5 | JS cannot read JWTs from `document.cookie` or `localStorage` | `PASS` | `spec.ts:99-108` | Checks `localStorage` and `document.cookie` via `page.evaluate`. |
| 6 | Login & Register JSON contain no raw Access/Refresh tokens | `PASS` | `spec.ts:50-54, 86-88` | Asserts `not.toContain('eyJ')` and `access`/`refresh` are `undefined`. |
| 7 | After Password Change, browser transitions to unauthenticated | `PASS` (with note) | `spec.ts:121-140` | `page.goto('/fa/dashboard')` redirects to `/fa/login`. Note: test invokes `fetch()` directly in `page.evaluate`, bypassing `authApi.changePassword()`'s `clearAuth()` call; redirect occurs because backend cleared cookies and `/users/me/` returned 401 on reload. |
| 8 | Previous Access Token rejected in independent Browser Context | `PASS` | `spec.ts:143-144` | `stolenCtx.request.get('/users/me/')` returns 401. |
| 9 | Previous Refresh Token rejected in independent Browser Context | `PASS` | `spec.ts:145-150` | `stolenCtx.request.post('/auth/refresh/')` returns 401. |
| 10 | CSRF token fetchable after logout or expired/revoked Access Token | `PASS` | `spec.ts:57, 145` | `regCtx` (post-register) and `stolenCtx` (post-revocation) both receive 200 from `/auth/csrf/`. |
| 11 | Re-login with new password succeeds | `PASS` | `spec.ts:162-168` | UI login with `updatedPassword` returns 200, followed by calculator & energy card creation. |
| 12 | Other user (User B) unaffected by User A password change | `FAIL` (Coverage Gap in E2E) | Not present in `spec.ts` | Covered in backend pytest `test_16_17_18_19_20_21_23`, but NOT tested in Playwright E2E. |

## 4. Visual Screenshot Inspection
- `e2e-login-dashboard.png`: Shows the `/fa/login` form with credentials filled in rather than `/fa/dashboard` (captured before Next.js client-side `router.push('/dashboard')` completed).
- `e2e-post-password-change-unauthenticated.png`: Correctly shows `/fa/login` after `/fa/dashboard` redirect.
- `e2e-post-reauth-calculator-card.png`: Shows authenticated user (`E2E` in header), calculation results, and Energy Card modal open.
