# Phase 18.4.2.2.1 — Browser-Level Security Evidence Audit

**Audit Type:** Independent Read-Only Security Acceptance Audit  
**Inspected Spec:** `abr-energy-frontend/e2e/phase-18-4-2-2-security-e2e.spec.ts`  
**Inspected Config:** `abr-energy-frontend/e2e/playwright.phase18.4.2.2.config.ts`  
**Raw Evidence:** `docs/reports/phase-18.4.2.2/evidence/playwright-e2e.log`, `e2e-sanitized-evidence.json`, `postgres-isolation-proof.txt`, `playwright-report/index.html`, and 3 PNG screenshots.

---

## 1. Isolation & Environment Verification

- **Dedicated PostgreSQL Test DB:** `postgres-isolation-proof.txt` confirms `SETTINGS_MODULE: config.settings.test`, `CONFIGURED_DB_NAME: abrenv_e2e_test`, `PG_CURRENT_DATABASE: abrenv_e2e_test`, `USER_COUNT_IN_TEST_DB: 0`, `HISTORY_COUNT_IN_TEST_DB: 1`, `SOLAR_PANEL_COUNT_IN_TEST_DB: 2`.
- **Isolated Backend Port `8001`:** `e2e-sanitized-evidence.json` records `"apiBase": "http://localhost:8001/api/v1"`. Live server on port `8000` was not touched.
- **Isolated Production Frontend Port `3001`:** `playwright.phase18.4.2.2.config.ts` runs `npx next start -p 3001` with `reuseExistingServer: false` and `baseURL: 'http://localhost:3001'`.
- **Real HTTP & Real Browser Contexts:** Zero request mocking (`page.route`) is used; all requests hit the real Next.js production build and real Django/PostgreSQL backend.

---

## 2. Scenario-by-Scenario Assertion Audit

| # | Browser / Context Action | Actual HTTP Request | Expected Status & Body | Cookie / CSRF / Storage / Identity Assertions |
|---|---|---|---|---|
| 1 | Visit `/fa/calculator` & click Calculate | `POST /api/v1/calculator/calculate/` | `200`, `history_id` truthy | `localStorage` has no `access_token`, `refresh_token`, or `abarenergy_session_id`; `abarenergy_anon_session` cookie has `httpOnly: true` |
| 2 | Open Energy Card, fill name & phone `09123456789`, check consents, publish | `POST /api/v1/calculator/cards/`, `POST .../publish/` | `200`/`201`, `200` + `share_token` | Screenshot `e2e-calculator-card-fa.png` captured |
| 3 | Separate browser context (`anonB`) probes card with spoofed `X-Session-ID` | `GET /api/v1/calculator/cards/<id>/` (`X-Session-ID: attacker-spoofed-session-123456`) | `403` | Spoofed `X-Session-ID` rejected; public `/fa/energy-card/<shareToken>` hides `09123456789` (`e2e-public-card-fa.png`) |
| 4 | `authCtx` fetches CSRF and registers user | `GET /api/v1/auth/csrf/`, `POST /api/v1/auth/register/` | `200`, `201`, no `eyJ`, `access`, or `refresh` in body | Verified in raw response text & JSON |
| 5 | `authPage.evaluate` `fetch` probes from browser JS | `POST /api/v1/auth/token/`, `POST /api/v1/auth/token/refresh/`, `POST /api/v1/auth/refresh/` (with `{"refresh": "dummy"}`) | `404`, `404`, `400`; none contain `eyJ` | Confirms browser JS cannot extract JWTs from any legacy or body-mode endpoint |
| 6 | UI Login on `/fa/login` | `POST /api/v1/auth/login/` | `200`, `access === undefined`, `refresh === undefined` | `localStorage` has no tokens; `document.cookie` does NOT contain `abarenergy_access_token` or `abarenergy_refresh_token` (`e2e-post-login.png`) |
| 7 | `authCtx` sends `Authorization: Bearer` with active cookies | `GET /api/v1/users/me/` (`Authorization: Bearer fake-extracted-jwt`) | `401` | Bearer rejected even when valid cookie is present |
| 8 | `authCtx` sends unsafe `PATCH` without/with invalid CSRF | `PATCH /api/v1/users/me/` | `403` (missing CSRF), `403` (invalid CSRF) | CSRF enforced on cookie-authenticated unsafe requests |
| 9 | `authCtx` refreshes with valid CSRF | `POST /api/v1/auth/refresh/` (`X-CSRFToken`) | `200`, `access === undefined`, `refresh === undefined` | Cookie-only refresh works without exposing JWTs |
| 10 | `authCtx` logs out & deletes account | `POST /api/v1/auth/logout/`, `GET /api/v1/users/me/`, re-login, `DELETE /api/v1/users/me/` | `200`, `401`, `200`, `200` | Session invalidated and test user cleaned up |

---

## 3. Assessment

All 10 scenarios are executed in a single sequential Playwright test (`playwright-e2e.log`: `1 passed (12.7s)`, exit code `0`) against real isolated servers and a dedicated PostgreSQL test database. Every assertion is backed by `e2e-sanitized-evidence.json` and visual screenshots. **PASS**.
