# Phase 18.4.2 — Isolated Playwright E2E Report (AUD-06)

## 1. Environment Isolation Proof
- **Live Server on Port 8000:** Untouched (`127.0.0.1:8000` remained listening throughout).
- **Dedicated Test PostgreSQL Database:** `abrenv_e2e_test` (on `localhost:5432`, created, migrated, and seeded via `seed_calculator_foundation --settings=config.settings.test`).
- **Proof File:** [postgres-isolation-proof.txt](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-18.4.2/evidence/postgres-isolation-proof.txt) (`PG_CURRENT_DATABASE: abrenv_e2e_test`, `DEBUG: False`, `TESTING: True`, `USER_COUNT_IN_TEST_DB: 0`, `HISTORY_COUNT_IN_TEST_DB: 0`, `SOLAR_PANEL_COUNT_IN_TEST_DB: 2`).
- **Isolated Backend:** `manage.py runserver 8001 --settings=config.settings.test --noreload` with `TEST_DB_NAME=abrenv_e2e_test` (stopped cleanly after E2E completion).
- **Isolated Frontend:** `next build` + `next start -p 3001` with `NEXT_PUBLIC_API_URL=http://localhost:8001/api/v1`.

## 2. Executed Scenarios (`phase-18-4-2-security-e2e.spec.ts`)
Command: `npx playwright test -c e2e/playwright.phase18.4.2.config.ts` (`EXIT_CODE=0`, 1/1 passed in `13.1s`).

| # | Scenario | Status | Verified Behavior |
|---|---|---|---|
| 1 | Anonymous Session creation | **PASS** | `POST /api/v1/calculator/calculate/` returns `200`, issues `HttpOnly` `abarenergy_anon_session` cookie (absent from `document.cookie` and `localStorage`). |
| 2 | Anonymous Session isolation | **PASS** | Distinct anonymous browser context B receives `404` on PDF export and `403` on Energy Card GET even with spoofed `X-Session-ID`. |
| 3 | Authenticated User isolation | **PASS** | Authenticated User B receives `403` when probing User/Anon A's `EnergyCard`. |
| 4 | Login | **PASS** | UI login form submits `POST /api/v1/auth/login/`, returns `200`, restores session on reload without storing JWTs in `localStorage`. |
| 5 | Refresh | **PASS** | `POST /api/v1/auth/refresh/` with `HttpOnly` cookie and `X-CSRFToken` returns `200` with no raw JWTs in JSON. |
| 6 | Logout | **PASS** | `POST /api/v1/auth/logout/` with `X-CSRFToken` returns `200`; subsequent `GET /api/v1/users/me/` returns `401`. |
| 7 | CSRF failure | **PASS** | `PATCH /api/v1/users/me/` without `X-CSRFToken` returns `403`. |
| 8 | Browser response contains no raw JWT | **PASS** | Register, Login, and Refresh JSON responses contain no `access`, `refresh`, or `tokens` keys. |
| 9 | Private PNG download without phone number | **PASS** | `AbarEnergy_Card.png` downloads without entering a phone number. |
| 10 | Public Energy Card | **PASS** | Public share link renders Energy Card while redacting `09123456789` and showing environmental `UNAVAILABLE` state. |
| 11 | Mobile behavior | **PASS** | Rendered cleanly at `390x844` viewport (`e2e-public-fa-mobile.png`). |
| 12 | Persian, English, and Arabic | **PASS** | Verified `/fa/energy-card/...`, `/en/energy-card/...` (`Scientific Data Pending`), and `/ar/energy-card/...` (`جاري استكمال البيانات العلمية`). |

## 3. Sanitized Evidence Artifacts
- [playwright-e2e.log](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-18.4.2/evidence/playwright-e2e.log)
- [e2e-sanitized-evidence.json](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-18.4.2/evidence/e2e-sanitized-evidence.json)
- [playwright-report/index.html](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-18.4.2/evidence/playwright-report/index.html)
- Screenshots: `e2e-private-card-fa.png`, `e2e-public-en.png`, `e2e-public-ar.png`, `e2e-public-fa-mobile.png` (no raw Cookie, Authorization headers, JWTs, or Storage State saved).
