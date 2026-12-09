# Phase 21 — Integration & E2E Test Report

## 1. Isolated Test Environment Setup
- **Database:** Created fresh PostgreSQL database `abrenv_e2e_phase21` (completely isolated from dev DB and `abrenv_test`).
- **Migrations & Data:** Applied all migrations, ran `seed_calculator_foundation`, imported 1123 cities via `import_iran_cities --apply`, synced zones via `sync_iran_city_zones --apply`, and created temporary E2E test accounts (`e2e_admin194@abarenergy.test`, `e2e_customer194@abarenergy.test`).
- **Servers:**
  - Backend: `python manage.py runserver 127.0.0.1:8000 --noreload` (`DJANGO_SETTINGS_MODULE=config.settings.test`, `TEST_DB_NAME=abrenv_e2e_phase21`)
  - Frontend: `npx next start -p 3000`
- **Cleanup:** Stopped both servers and dropped `abrenv_e2e_phase21` immediately after E2E completion.

## 2. Phase 21 Playwright E2E Results (`phase21-e2e.mjs`)
- **Command:** `node ".../phase21-e2e.mjs"`
- **Exit Code:** `0` (`scenarios_failed=0`, `responsive_failed=0`)
- **Raw Log:** [playwright-phase21-e2e.log](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-21/evidence/playwright-phase21-e2e.log)

| Scenario | Result | Observed Details |
|---|---|---|
| `01_fa_calculator_load_rtl` | **PASS** | `dir="rtl"`, `consoleErrorsCount=0` |
| `02_fa_server_calculation` | **PASS** | HTTP 200 `/calculator/calculate/`, `panelCount=6`, `requiredW=3406.58`, `batteryAh=337.11` |
| `03_fa_pdf_download` | **PASS** | HTTP 200 `/calculator/pdf/`, `content-type: application/pdf` |
| `04_fa_energy_card_modal` | **PASS** | Energy Card dialog opened cleanly (`modalVisible=true`) |
| `05_stale_result_invalidation` | **PASS** | Clear All & Reset Defaults cleared stale results (`pdfCountAfterClear=0`, `pdfCountAfterReset=0`) |
| `06_en_calculator_locale` | **PASS** | `dir="ltr"`, H1 `"Off-grid solar plant calculator"`, `consoleErrorsCount=0` |
| `06_ar_calculator_locale` | **PASS** | `dir="rtl"`, H1 `"حاسبة محطة الطاقة الشمسية خارج الشبكة"`, `consoleErrorsCount=0` |
| `07_customer_login_and_history` | **PASS** | Login HTTP 200, navigated to `/en/dashboard/calculations` |
| `08_admin_page_zones` | **PASS** | Admin login HTTP 200, `/en/admin/zones` rendered |
| `08_admin_page_appliances` | **PASS** | `/en/admin/appliances` rendered |
| `08_admin_page_panels` | **PASS** | `/en/admin/panels` rendered |

## 3. Observations on Legacy E2E Specs
- Running legacy `e2e/phase-19-4-calculator-e2e.spec.ts` on `127.0.0.1:3000` (default in `playwright.config.ts`) failed CORS/cookie origin alignment with `localhost:8000`.
- Re-running with `PLAYWRIGHT_BASE_URL=http://localhost:3000` passed steps 01–104 and timed out at line 110 waiting for the PDF button after `Reset Defaults` — because Phase 20.5 intentionally invalidates stale results on reset so users must recalculate first. The product behavior is correct; the legacy Phase 19.4 spec needs updating if kept in CI.

## 4. Verdict
**PASS** — All live calculator, localization, auth, admin, stale-invalidation, PDF, Energy Card, and responsive workflows passed against the isolated test database.
