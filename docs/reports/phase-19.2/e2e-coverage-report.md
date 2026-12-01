# Phase 19.2 — Playwright E2E Coverage Report

## 1. Isolated Environment
- **Backend**: Django (`config.settings.local`, `DEBUG=True`) running on `http://localhost:8019` connected to dedicated PostgreSQL database `abrenv_e2e_p192` (production `abrenv_db` untouched).
- **Frontend**: Next.js 15.5.21 production build (`NEXT_DIST_DIR=.next-e2e`, `NEXT_PUBLIC_API_URL=http://localhost:8019/api/v1`) running on `http://localhost:3019`.
- **Seeded Dataset**: 12 `CalculationHistory` records (including today/older dates, Tehran/Shiraz, Zone 1/Zone 2, Cooling/Lighting, `AE-620M`/`AE-550M`, `off_grid`/`hybrid`, `lithium`/`lead_acid`, duplicate variant entries, fallback `calculation_details.energy.appliances`, zero-value record, anonymous sessions) + 2 `EnergyCard` records (`1` public, `1` private).

## 2. Executed Assertions (`abr-energy-frontend/e2e/phase-19-analytics.spec.ts`)

| Requirement | What Was Verified | Result |
| :--- | :--- | :---: |
| **6.1 KPI Assertions** | Fetched real `/overview/` JSON and asserted rendered Persian-formatted UI values (`fa-IR`) in all 10 available KPI cards + `UNAVAILABLE` badges on `failed_calculations` & `completion_rate` + `anonymous_sessions_count` subtitle + table `total_records` badge. | **PASS** |
| **6.2 All 10 Filters + Reset + Pagination** | Exercised `start_date`, `end_date`, `province_id`, `city_id`, `zone_id`, `category_id`, `appliance_id`, `panel_model`, `system_type`, `battery_type`, and Reset. For every filter, verified outgoing API query params, HTTP `200`, `overview.kpis.total_calculations.value === calculations.count`, and rendered UI KPI & table count updates. Tested page 2 pagination. | **PASS** |
| **6.3 Excel Export Content Audit** | Downloaded both full (`phase19_2_analytics_export.xlsx`) and filtered (`filtered_hybrid_export.xlsx`) workbooks; parsed via `openpyxl` to verify all 6 sheet names, `Executive Summary` numeric parity with `/overview/`, `Calculations` row count parity, `Metadata` (`Timezone=Asia/Tehran`, `Exported Calculation Rows`, `Filter: system_type`), and zero PII leakage (`email`, `phone_number`, `display_name`). | **PASS** |
| **6.4 Empty State** | Selected `status=failed`, verified HTTP `200` empty response, KPIs reset to `۰` / `—` (no stale values), zero `.animate-pulse` loading skeletons, visible empty state message, and full-page screenshot `phase19-2-empty-state.png`. | **PASS** |
| **6.5 Mobile (`390x844`)** | Verified `documentElement.scrollWidth <= clientWidth` both with mobile filter drawer closed and open, verified KPIs, filters, charts, table, and Export button visibility, and captured full-page screenshot `phase19-2-mobile-rtl.png`. | **PASS** |
| **6.6 Unauthorized Role** | Logged in as `e2e_customer@abarenergy.test`, verified `/api/v1/admin/analytics/overview/` returns `403`, and verified `/fa/admin/analytics` blocks/redirects away from analytics. | **PASS** |

## 3. Evidence Artifacts
- [phase19-2-desktop-rtl.png](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-19.2/evidence/phase19-2-desktop-rtl.png)
- [phase19-2-empty-state.png](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-19.2/evidence/phase19-2-empty-state.png)
- [phase19-2-mobile-rtl.png](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-19.2/evidence/phase19-2-mobile-rtl.png)
- [phase19_2_analytics_export.xlsx](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-19.2/evidence/phase19_2_analytics_export.xlsx)
- [filtered_hybrid_export.xlsx](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-19.2/evidence/filtered_hybrid_export.xlsx)
- [playwright-e2e.txt](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-19.2/evidence/playwright-e2e.txt)
