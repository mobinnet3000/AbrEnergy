# Phase 19.2 — Changed Files

## Modified Source & Test Files
1. [analytics_service.py](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/AbrEnergy/apps/calculator/analytics_service.py)
   - F-01: Per-metric `valid_*_count` annotations and independent weighted averaging in `get_geography_analytics` / `_merge_bucket`.
   - F-02: Added `system_type`, `category_id`, and `appliance_id` filtering in `get_filtered_energy_cards_qs`.
   - F-03: Extracted shared `_extract_snapshot_items`, `_resolve_snapshot_item_ids`, and `_build_variant_appliance_map`, unifying `_matching_calc_ids_for_appliance_filters` with `get_appliances_analytics`.
   - F-04: Updated `get_trends_analytics` (`new_calculator_users`) to intersect each user's global first-ever calculation with `get_filtered_calculations_qs(filters)`.
   - F-05: Added `seen_variants_in_calc` in `get_appliances_analytics` to count distinct calculations per variant without dropping quantity/energy sums.
2. [analytics_excel.py](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/AbrEnergy/apps/calculator/analytics_excel.py)
   - Aligned `Appliance Count` column extraction with `_extract_snapshot_items` for legacy `calculation_details.energy.appliances` snapshots.
3. [analytics.py](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/AbrEnergy/apps/calculator/api/v1/views/analytics.py)
   - Aligned `appliance_count` field in `AdminAnalyticsCalculationsView` with `_extract_snapshot_items`.
4. [phase-19-analytics.spec.ts](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/abr-energy-frontend/e2e/phase-19-analytics.spec.ts)
   - F-06: Added numeric UI-vs-API KPI assertions, full 10-filter coverage + reset + pagination, deep XLSX 6-sheet content & PII verification via `openpyxl`, full-page empty state & mobile 390px overflow assertions, and customer 403 verification.
5. [playwright.phase19.config.ts](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/abr-energy-frontend/e2e/playwright.phase19.config.ts)
   - Standardized `baseURL` to `http://localhost:3019` to match same-site cookie semantics with `http://localhost:8019` across middleware redirects.

## Added Test & Report Artifacts
6. [test_phase19_2_remediation.py](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/AbrEnergy/apps/calculator/tests/test_phase19_2_remediation.py)
   - Independent regression & remediation test suite covering F-01 through F-05.
7. `docs/reports/phase-19.2/` (11 markdown reports + `evidence/` logs, screenshots, and exported `.xlsx` samples).

*Note: All pre-existing uncommitted changes across the repository were preserved untouched, and no Git commit or push was performed.*
