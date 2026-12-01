# Phase 19.3 — Test Coverage & Regression Audit

## 1. Test Inventory

### A. Backend Calculator Tests (`AbrEnergy/apps/calculator/tests/`)
| File | Scope Covered |
| :--- | :--- |
| `test_calculator.py` | Legacy `calculate_off_grid` unit tests (5 tests) |
| `test_engineering_calculator.py` | Approved formulas (`E`, `P`, `B`, 48V/12V), `/calculate/`, `/pdf/` API (17 tests) |
| `test_phase14_foundation.py` | Appliance/Variant/Category/Zone/City CRUD, bulk assign, RBAC, legacy compat (13 tests) |
| `test_phase15_load_builder.py` | `default_quantity`, `icon`, public categories & catalog API (7 tests) |
| `test_phase16_solar_sizing.py` | `SolarPanel` CRUD, `ceil(P / panel_w)`, 620W/550W sizing, PDF recommendations (15 tests) |
| `test_phase17_1_server_authoritative.py` | Server wattage authority, `is_custom` contract, `MAX_APPLIANCE_QUANTITY=1000`, PDF trust boundary & `history_id` ownership (25 tests) |
| `test_phase17_catalog_builder.py` | Public active filtering & catalog-backed calculation (2 tests) |
| `test_phase18_energy_card_gamification.py` | EnergyCard lifecycle, phone/consent validation, token hash/revoke/regenerate, gamification anti-farming, achievement admin RBAC (14 tests) |
| `test_phase18_3_security_privacy_env.py` | Private PNG without phone, `EnvironmentalFactor` `UNAVAILABLE` vs `VERIFIED` math, retention dry-run/apply (13 tests) |
| `test_phase18_4_security_auth_audit.py` | `AnonymousSession` HttpOnly cookie, CSRF, ownership isolation, rate limit, Postgres concurrency (21 tests) |
| `test_phase18_4_2_hardening_and_isolation.py` | Ownership isolation matrix & auth hardening (8 tests) |
| `test_phase19_analytics.py` | Admin BI analytics endpoints, XLSX export, formula injection, RBAC, N+1 query guard (17 tests) |
| `test_phase19_2_remediation.py` | Phase 19.1 findings `F-01`..`F-05` regression tests (6 tests) |

### B. Frontend Calculator Unit/Component Tests (Vitest)
| File | Tests | Scope & Mock Level |
| :--- | :---: | :--- |
| `src/app/[locale]/(public)/calculator/calculator-flow.test.tsx` | 6 | Shell, quick-add, mocked `/calculate/` & `/pdf/` |
| `src/app/[locale]/(public)/calculator/phase16-recommendations.test.tsx` | 4 | Scenario bar, panel selector, 10-point results (mocked `axiosInstance`) |
| `src/__tests__/calculator/phase-15-load-builder.test.tsx` | 6 | `IsometricBuilding`, `LiveEnergySummary`, `ApplianceCatalogGrid`, `CustomApplianceDialog` |
| `src/__tests__/calculator/phase-17-interactive-builder.test.tsx` | 4 | Range clamping, active/inactive toggle, `LiveEnergySummary` & `IsometricBuilding` |
| `src/__tests__/calculator/phase-17-1-payload-integrity.test.tsx` | 2 | Payload excludes `power_w` for catalog items & sends `is_custom: true` (mocked) |
| `src/__tests__/calculator/phase-18-energy-card-gamification.test.tsx` | 3 | `EnergyCardVisual`, `EnergyCardModal` phone/consent, `GamificationPanel` |
| `src/components/calculator/EnergyCardVisual.test.tsx` | 3 | Zagros Oak `UNAVAILABLE` / `PROVISIONAL` / `VERIFIED` multilingual rendering |
| `src/app/[locale]/admin/appliances/appliances-crud.test.tsx` | 5 | Admin appliances UI (mocked unpaginated array) |
| `src/app/[locale]/admin/zones/zones-crud.test.tsx` | 4 | Admin zones/cities/import UI (mocked 3-city array) |
| `src/app/[locale]/admin/panels/panels-crud.test.tsx` | 4 | Admin solar panels CRUD UI (mocked 2-panel array) |
| `src/app/[locale]/admin/analytics/page.test.tsx` | 6 | Admin analytics dashboard KPIs, charts, Excel export |

### C. Playwright E2E Specs (`abr-energy-frontend/e2e/`)
- `phase-14-capture-evidence.spec.ts` (Admin appliances, zones, calculator screenshot capture)
- `phase-15-capture-evidence.spec.ts` (Isometric building, live summary, responsive, EN/AR visual capture)
- `phase-16-capture-evidence.spec.ts` (Scenarios, 550W/620W panel switch, PDF, admin panels CRUD)
- `phase-17-interactive-builder.spec.ts` (9 interactive builder proofs + responsive — **known regression in Phase 18**)
- `phase-18-energy-card.spec.ts` (Energy Card & Gamification E2E — uses legacy `X-Session-ID` header in negative checks)
- `phase-18-3-full.spec.ts` (Private PNG without phone, Zagros Oak, `fa/en/ar` + mobile)
- `phase-18-4-security-e2e.spec.ts` (HttpOnly `abarenergy_anon_session` cookie, CSRF, isolation, auth transitions)
- `phase-19-analytics.spec.ts` (Analytics KPIs, 10 filters, XLSX verification)

---

## 2. Safe Tests Executed in Phase 19.3

| Suite | Command | Result | Exit Code | Raw Log |
| :--- | :--- | :---: | :---: | :--- |
| Backend Calculator Pytest (`abrenv_test`) | `cd AbrEnergy && python -m pytest apps/calculator/tests/ -v` | **163 passed** (`0 failed`, `6.03s`) | `0` | [pytest-calculator.txt](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-19.3/evidence/pytest-calculator.txt) |
| Frontend Calculator Vitest (11 files) | `cd abr-energy-frontend && npx vitest run ...` | **47 passed** (`0 failed`, `6.16s`) | `0` | [vitest-calculator.txt](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-19.3/evidence/vitest-calculator.txt) |
| Frontend TypeScript Check | `cd abr-energy-frontend && npx tsc --noEmit` | **0 errors** | `0` | [tsc-typecheck.txt](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-19.3/evidence/tsc-typecheck.txt) |

**Tests Not Executed (Safety Disclosure):**
- Full backend `pytest` outside `apps/calculator/tests/`, full frontend `vitest` (non-calculator suites), ESLint, `next build`, and live Playwright E2E suites were **not** executed so as not to interact with running dev servers/databases or alter runtime artifacts.

---

## 3. Known Regressions & Coverage Gaps

1. **Known E2E Regression (`phase-17-interactive-builder.spec.ts`):**
   - Documented in [playwright-phase17-regression.log](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-18/evidence/playwright-phase17-regression.log): failed at line 165 (`غیرفعال کردن تجهیز`) with 90s timeout because `<div data-base-ui-inert>` / fixed `<header data-testid="site-header">` intercepted pointer events after Base UI Select interaction + scroll.
2. **Mocked Admin Tests Mask Critical Pagination Bug:**
   - `zones-crud.test.tsx`, `appliances-crud.test.tsx`, and `panels-crud.test.tsx` mock raw arrays (`[...]`) instead of DRF's paginated `{ count: 1123, results: [...] }` envelope, completely missing the 20-item truncation in `/admin/zones`.
3. **Missing Unit/Integration Test Coverage:**
   - **Customer Calculation History (`/dashboard/calculations`)**: Zero tests verifying `CalculationHistoryListSerializer` fields, currency/unit formatting, or detail modal content.
   - **Public Energy Card Page (`/[locale]/energy-card/[token]`)**: No Vitest component test covering loading, valid card, and invalid/revoked 404 state.
   - **Province → City Cascade & Manual PSH Override**: No frontend test verifies selecting province → fetching cities → updating `psh` → sending `city` in payload.
   - **Catalog Fetch Failure / Default Panel Change**: No test verifies behavior when `/catalog/appliances/` fails or when admin sets `AE-550M` as `is_default=True`.
   - **RBAC Consistency Test for `product_manager`**: No test cross-checks `admin-permissions.ts` (`CALCULATOR_MANAGER_ROLES`) against backend `IsCalculatorAdmin`.
   - **Multilingual `/en/calculator` & `/ar/calculator` Workflow**: Only `/fa/calculator` is exercised in calculator E2E; `en`/`ar` were only screenshot-checked in Phase 15 (which itself caught Persian text leaking onto `/en/calculator`).
   - **Rooftop Dynamic Panel Count**: No test asserts that `IsometricBuilding` updates roof panels when `panel_count` changes (because the roof is currently static).
   - **Stale `phase-18-energy-card.spec.ts`:** Still uses `X-Session-ID` headers superseded in Phase 18.4.
