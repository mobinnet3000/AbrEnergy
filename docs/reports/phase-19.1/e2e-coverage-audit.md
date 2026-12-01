# Phase 19.1 — E2E Coverage Audit

## 1. Audited Files
- `abr-energy-frontend/e2e/phase-19-analytics.spec.ts`
- `abr-energy-frontend/e2e/playwright.phase19.config.ts`
- `docs/reports/phase-19/evidence/phase19-01-analytics-desktop-rtl.png`
- `docs/reports/phase-19/evidence/phase19-02-empty-state.png`
- `docs/reports/phase-19/evidence/phase19-03-analytics-mobile-rtl.png`

## 2. Playwright Configuration (`playwright.phase19.config.ts`)
- `baseURL`: `http://127.0.0.1:3019`
- `workers`: `1`, `retries`: `0`, `timeout`: `120000`, `expect.timeout`: `15000`
- `trace`: `'off'`, `screenshot`: `'off'`, `video`: `'off'`
- No `webServer` block — expects externally running frontend (`:3019`) and backend (`:8019`).

## 3. Scenario-by-Scenario Audit

| # | Scenario in `phase-19-analytics.spec.ts` | What is Actually Executed | Real Backend & Isolated DB? | Verdict |
| :-: | :--- | :--- | :--- | :---: |
| 1 | Admin UI Login (`lines 7-17, 27`) | Fills `/fa/login`, intercepts `POST /api/v1/auth/login/` -> asserts `200` | Yes (`e2e_admin@abarenergy.test`) | **PASS** |
| 2 | Dashboard Load & RTL (`lines 30-43`) | Waits for `GET /api/v1/admin/analytics/overview/` -> `200`, `waitUntil: 'networkidle'`, checks `html[dir="rtl"]`, saves `phase19-01-analytics-desktop-rtl.png` (`fullPage: true`) | Yes — screenshot shows 15 real records, charts, and table loaded | **PASS** |
| 3 | Date & Province Filters (`lines 46-66`) | Fills `start_date=today`, waits for `overview/?start_date=...` -> `200`; selects option 1 of `province_id` -> `200`; resets filters | Yes, but does NOT assert filtered KPI values or chart counts | **PARTIAL** |
| 4 | Pagination (`lines 69-75`) | Clicks Next if enabled, waits for `calculations/?...page=2` -> `200` | Yes | **PASS** |
| 5 | Excel Export (`lines 78-85`) | Clicks Export, waits for `download` event, asserts `.xlsx` filename & `size > 1000`, saves `sample_analytics_export.xlsx` | Yes, but E2E does NOT parse/verify XLSX sheets or values (covered only in backend pytest) | **PARTIAL** |
| 6 | Empty State (`lines 88-97`) | Selects `status=failed`, waits for `calculations/?...status=failed` -> `200`, asserts empty text visible, saves `phase19-02-empty-state.png` (`fullPage: false`) | Yes, though `fullPage: false` cuts off the empty table below the fold and Excel toast is still visible | **PARTIAL** |
| 7 | Mobile RTL (`lines 100-104`) | Resizes to `390x844`, saves `phase19-03-analytics-mobile-rtl.png` (`fullPage: false`) | Yes (only top 4 KPI cards captured) | **PARTIAL** |
| 8 | Unauthorized Customer (`lines 107-117`) | Logs in as `e2e_customer@abarenergy.test`, calls `fetch('http://127.0.0.1:8019/api/v1/admin/analytics/overview/', { credentials: 'include' })` -> asserts `403`, navigates to `/fa/admin/analytics` -> asserts URL is not `/admin/analytics` | Yes — real backend `403` verified | **PASS** |

## 4. Key Gaps Identified
1. **No numeric KPI parity assertions in E2E**: E2E verifies HTTP `200` and visibility, not that rendered KPI numbers match the seeded DB values.
2. **Untested filters in E2E**: `end_date`, `city_id`, `zone_id`, `category_id`, `appliance_id`, `panel_model`, `system_type`, `battery_type`, and table sorting are not exercised in E2E.
3. **Excel content not verified in E2E**: Only `size > 1000` bytes and `.xlsx` suffix are checked in Playwright.
4. **Pure assertion vs real interaction**: All 8 steps perform real UI/network interactions; none are mock-only, though step 3/5/6 lack value-level assertions.
