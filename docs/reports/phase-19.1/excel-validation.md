# Phase 19.1 — Excel Export Validation Report

## 1. Inspected Artifacts
- Source: `AbrEnergy/apps/calculator/analytics_excel.py` (`build_analytics_excel`, `sanitize_excel_cell`)
- Sample export: `docs/reports/phase-19/evidence/sample_analytics_export.xlsx` (inspection log: `docs/reports/phase-19.1/evidence/sample-xlsx-inspection.txt`)
- Backend test: `test_excel_export_sheets_filters_formula_injection_and_audit` & `test_sanitize_excel_cell_helper`

## 2. Checklist Verification

| Check | Result | Evidence | Status |
| :--- | :---: | :--- | :---: |
| Valid XLSX structure | Openable by `openpyxl` without errors | `sample-xlsx-inspection.txt` loaded all sheets cleanly | **PASS** |
| All 6 required sheets present | `Executive Summary`, `Calculations`, `Appliance Usage`, `Geographic Analysis`, `System Capacity`, `Metadata` | Verified in `sample_analytics_export.xlsx` | **PASS** |
| Values match API | Calls `get_overview_analytics`, `get_appliances_analytics`, `get_geography_analytics`, `get_capacity_analytics`, `get_calculations_queryset` | Exact match in `sample_analytics_export.xlsx` (e.g., 15 calcs, 5000 Wh avg, 1.24 kW avg) | **PASS** |
| Filters applied | Same `AnalyticsFilterParams` passed to all 5 service calls and logged in `Metadata` | `test_excel_export_sheets_filters_formula_injection_and_audit` (filtered Tehran -> 1 row) + `Metadata` rows | **PASS** |
| Formula Injection mitigated | `sanitize_excel_cell` prefixes `'`, `+`, `-`, `@`, `\t`, `\r` (after `lstrip(" ")`) with `'` | Tested on `=SUM(A1:A2)` -> `'=SUM(A1:A2)` | **PASS** |
| No unnecessary PII | No `email`, `phone_number`, `display_name`, `user_id`, `session_id`, `ip_address` in any sheet | Verified all 16 rows of `Calculations` in `sample_analytics_export.xlsx` | **PASS** |
| Dates, units & Metadata | Dates in `Asia/Tehran`, units in headers/columns, `Metadata` has `Generated At`, `Timezone`, `Exported Calculation Rows`, `Row Limit Applied`, snapshot coverage, and all 11 filter values | Verified in `sample-xlsx-inspection.txt` | **PASS** |

## 3. Observations (Non-Blocking / Scope Notes)
- `Appliance Usage` sheet exports `appliances_data["top_appliances"]`, which is capped at 25 items in `analytics_service.py:760` (matching the API `top_appliances[:25]`).
- `Geographic Analysis` sheet includes `Province` and `City` rows (with `Province | Zone` in column 3) but does not emit a separate `Zone` summary section (`geo_data["by_zone"]`).
- `Calculations` sheet caps at `MAX_EXPORT_ROWS = 10000` and records `Row Limit Applied` in `Metadata`.
