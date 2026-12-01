# Phase 19.2 — Finding Resolution Log (F-01 to F-06)

## F-01: Geography Weighted Averages (`get_geography_analytics` / `_merge_bucket`)
- **Problem Description**: `avg_daily_consumption_wh`, `avg_pv_capacity_kw`, and `avg_panel_count` in `by_province` and `by_zone` were weighted by total `calculations_count` instead of each metric's valid (`> 0`) sample count, causing inflated/distorted averages whenever zero values existed.
- **Root Cause**: `_merge_bucket` multiplied `row["avg_daily_kwh"]`, `row["avg_pv_kw"]`, and `row["avg_panel_count"]` by `cnt = row["calculations_count"]` instead of per-metric `Count("id", filter=Q(...__gt=0))`.
- **Modified File & Function**: `AbrEnergy/apps/calculator/analytics_service.py` -> `get_geography_analytics` / `_merge_bucket`.
- **Fix Implemented**: Added independent SQL annotations `valid_kwh_count`, `valid_pv_count`, and `valid_panel_count` (`Count("id", filter=Q(<field>__gt=0))`). Updated `_merge_bucket` to accumulate `group_avg * group_valid_count` and divide by `sum(group_valid_count)` independently per metric, returning `None` when `valid_count == 0` while keeping `calculations_count` separate.
- **Pre-fix Reproduction**: `test_f01_audit_scenario_with_zeros_matches_overview` failed with `6333.33 == 7000.0`, and `test_f01_all_zero_and_independent_metric_counts` failed with `3333.33 == 3000.0` (`evidence/pre-fix-reproduction.txt`).
- **Post-fix Verification**: Both tests in `TestF01GeographyWeightedAverages` passed (`7000.0 Wh`, `1.5 kW`, `3.0 panels`, matching `overview/`, plus `null` for all-zero records) (`evidence/post-fix-remediation-tests.txt`).
- **Final Status**: **PASS**

## F-02: EnergyCard Filters (`get_filtered_energy_cards_qs`)
- **Problem Description**: `get_filtered_energy_cards_qs` ignored `system_type`, `category_id`, and `appliance_id`, causing `energy_cards_created` and `energy_cards_public` to include non-matching EnergyCards.
- **Root Cause**: `EnergyCard` stores `city`, `battery_type`, `panel_model_name`, and `created_at` directly, while `system_type` and appliance/category snapshots live on the linked `CalculationHistory` (`EnergyCard.calculation` ForeignKey). Those FK filters were omitted.
- **Modified File & Function**: `AbrEnergy/apps/calculator/analytics_service.py` -> `get_filtered_energy_cards_qs`.
- **Fix Implemented**: Added `qs = qs.filter(calculation__system_type=filters.system_type)` when `system_type` is set, and when `appliance_id` or `category_id` is set, scoped `CalculationHistory` IDs referenced by `qs.filter(calculation_id__isnull=False)` through `_matching_calc_ids_for_appliance_filters` and filtered `qs` by `calculation_id__in=matched_calc_ids` with `.distinct()`. Cards with `calculation=None` are excluded when calculation-only filters are active. Preserved `EnergyCard.created_at` date filtering.
- **Pre-fix Reproduction**: `test_f02_system_type_category_appliance_and_excel_parity` failed (`assert 3 == 1`) under `system_type=hybrid` (`evidence/pre-fix-reproduction.txt`).
- **Post-fix Verification**: `TestF02EnergyCardFilters::test_f02_system_type_category_appliance_and_excel_parity` passed, verifying `overview/` and `/export/` XLSX parity across `system_type`, `category_id`, `appliance_id`, combined AND, and empty matches (`evidence/post-fix-remediation-tests.txt`).
- **Final Status**: **PASS**

## F-03: Appliance Snapshot Filtering (`_matching_calc_ids_for_appliance_filters`)
- **Problem Description**: `_matching_calc_ids_for_appliance_filters` only inspected `CalculationHistory.appliances`, ignoring historical snapshots stored in `calculation_details.energy.appliances`, and did not resolve variant-only snapshots or preserve snapshot `category_id`.
- **Root Cause**: Duplicate snapshot parsing logic diverged from `get_appliances_analytics`.
- **Modified File & Functions**: `AbrEnergy/apps/calculator/analytics_service.py` (`_extract_snapshot_items`, `_resolve_snapshot_item_ids`, `_build_variant_appliance_map`, `_matching_calc_ids_for_appliance_filters`); aligned `appliance_count` extraction in `analytics_excel.py` and `api/v1/views/analytics.py`.
- **Fix Implemented**: Extracted shared `_extract_snapshot_items` (supporting both `appliances` and `calculation_details.energy.appliances`) and `_resolve_snapshot_item_ids` (resolving parent `appliance_id` from `ApplianceVariant` only when `appliance_id` is omitted in the snapshot, prioritizing snapshot `category_id` over catalog, and safely handling unknown/invalid variant IDs). Each calculation ID is added at most once (`break` on first match).
- **Pre-fix Reproduction**: `test_f03_both_paths_duplicates_and_variants` failed (`assert 3 == 4`) (`evidence/pre-fix-reproduction.txt`).
- **Post-fix Verification**: `TestF03ApplianceSnapshotFilterParity::test_f03_both_paths_duplicates_and_variants` passed across all 6 fixture cases and matched `get_appliances_analytics` (`evidence/post-fix-remediation-tests.txt`).
- **Final Status**: **PASS**

## F-04: Trends `new_calculator_users` Filtering (`get_trends_analytics`)
- **Problem Description**: `new_calculator_users` queried `CalculationHistory.objects.filter(user__isnull=False)` globally without applying non-date filters (`province_id`, `city_id`, `zone_id`, `category_id`, `appliance_id`, `panel_model`, `system_type`, `battery_type`).
- **Root Cause**: `first_calc_per_user` only computed `Min("created_at")` and filtered dates in Python without checking whether each user's global first-ever calculation matched the active filter set.
- **Modified File & Function**: `AbrEnergy/apps/calculator/analytics_service.py` -> `get_trends_analytics`.
- **Fix Implemented**: Determined each registered user's global first-ever calculation across all `CalculationHistory` (`order_by("user_id", "created_at", "id").distinct("user_id")` on PostgreSQL, with deterministic fallback on non-PostgreSQL backends), then intersected with `calc_qs = get_filtered_calculations_qs(filters)` and grouped by `trunc_fn("created_at")` in `Asia/Tehran` across `daily`, `weekly`, and `monthly` granularities.
- **Pre-fix Reproduction**: `test_f04_all_new_and_returning_user_scenarios` failed (`Expected 1 new user ..., got 4`) (`evidence/pre-fix-reproduction.txt`).
- **Post-fix Verification**: `TestF04TrendsNewUsersFilters::test_f04_all_new_and_returning_user_scenarios` passed across all 6 user scenarios, all non-date filters, and all 3 granularities (`evidence/post-fix-remediation-tests.txt`).
- **Final Status**: **PASS**

## F-05: Variant Double-Counting (`get_appliances_analytics`)
- **Problem Description**: `variant_stats` incremented `usage_count` on every snapshot item occurrence rather than once per distinct calculation.
- **Root Cause**: `seen_variants_in_calc` tracking set was missing (unlike `seen_apps_in_calc` and `seen_cats_in_calc`).
- **Modified File & Function**: `AbrEnergy/apps/calculator/analytics_service.py` -> `get_appliances_analytics`.
- **Fix Implemented**: Added `seen_variants_in_calc = set()` per calculation so `variant_stats[vid_str]["usage_count"]` increments at most once per calculation while `variant_stats[vid_str]["total_energy_wh"]` and `app_stats["total_quantity"]` / `app_stats["total_energy_wh"]` continue accumulating all entries.
- **Pre-fix Reproduction**: `test_f05_duplicate_variant_in_single_calc_counts_distinct_calcs` failed (`assert 3 == 2`) (`evidence/pre-fix-reproduction.txt`).
- **Post-fix Verification**: `TestF05VariantDoubleCounting::test_f05_duplicate_variant_in_single_calc_counts_distinct_calcs` passed (`usage_count == 2`, `total_energy_wh == 3000.0`, `total_quantity == 4`) (`evidence/post-fix-remediation-tests.txt`).
- **Final Status**: **PASS**

## F-06: Playwright E2E Coverage (`phase-19-analytics.spec.ts`)
- **Problem Description**: E2E lacked numeric UI-vs-API KPI assertions, covered only 3 filters, checked XLSX only by file size/extension, used `fullPage: false` for empty state and mobile screenshots, and did not verify `390px` horizontal overflow.
- **Root Cause**: Minimal initial E2E smoke script from Phase 19.
- **Modified Files**: `abr-energy-frontend/e2e/phase-19-analytics.spec.ts`, `abr-energy-frontend/e2e/playwright.phase19.config.ts`.
- **Fix Implemented**: Added numeric Persian-formatted UI-vs-API assertions for all 12 KPIs, interactive verification of all 10 filters (+ `status=failed` empty state + reset) verifying request URL, 200 JSON, KPI count, and table badge parity, deep XLSX parsing via `openpyxl` verifying all 6 sheets, KPI parity, metadata, filter logging, and zero PII, full-page Empty State verification (no stale data or permanent loading), `390px` mobile layout & overflow check (`scrollWidth <= clientWidth` with filters closed and open), and customer `403` check.
- **Pre-fix Verification**: Phase 19.1 audit (`docs/reports/phase-19.1/e2e-coverage-audit.md`) recorded `PARTIAL`.
- **Post-fix Verification**: Isolated Playwright run passed `1/1` in `11.2s` against real Django (`abrenv_e2e_p192`) and Next.js production server (`evidence/playwright-e2e.txt`).
- **Final Status**: **PASS**
