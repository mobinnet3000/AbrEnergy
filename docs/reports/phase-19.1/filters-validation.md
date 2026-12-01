# Phase 19.1 — Filters Validation Report

## 1. Filter Parameters Audited
Shared filter parser: `parse_analytics_filters` (`AbrEnergy/apps/calculator/analytics_service.py:100-138`).
Supported parameters:
- `start_date`, `end_date` (validated ISO `YYYY-MM-DD`, `start_date <= end_date`, bounded in `Asia/Tehran`)
- `province_id`, `city_id`, `zone_id` (UUID-validated)
- `category_id`, `appliance_id` (UUID-validated)
- `panel_model` (string, matched case-insensitively)
- `system_type` (`on_grid`, `off_grid`, `hybrid`)
- `battery_type` (`lead_acid`, `lithium`, `tubular`)
- `status` (`all`, `success`, `failed`)

## 2. API & Excel Filter Parity
- **Views (`analytics.py`)**: All endpoints (`overview`, `trends`, `appliances`, `geography`, `capacity`, `calculations`, `export`) call `parse_analytics_filters(request.query_params)` and pass `AnalyticsFilterParams` to the same `analytics_service.py` functions.
- **Excel (`analytics_excel.py:49-58`)**: Calls `get_overview_analytics(filters)`, `get_appliances_analytics(filters)`, `get_geography_analytics(filters)`, `get_capacity_analytics(filters)`, and `get_calculations_queryset(filters, ordering="-created_at")`.
- **Verdict on API-Excel parity**: **PASS** (both use identical service functions for the same filter set).

## 3. Filter Logic Findings

| Filter / Combination | Expected Behavior | Observed Behavior | Status |
| :--- | :--- | :--- | :---: |
| `start_date` & `end_date` | Inclusive `Asia/Tehran` day bounds; 400 if `start > end` | Matches `00:00:00` to `23:59:59.999999` Tehran time; returns 400 on invalid range | **PASS** |
| `province_id` / `city_id` / `zone_id` | Logical AND; resolves active `City` `name` & `name_en` | Correctly ANDs `province_id`, `id`, `zone_id` on `City` and matches `city__iexact` | **PASS** |
| `panel_model` | Filter by `calculation_details.solar.panel_model_name` | `calculation_details__solar__panel_model_name__iexact` | **PASS** |
| `system_type` & `battery_type` | Exact match on `CalculationHistory` | Matches `CalculationHistory` fields | **PASS** |
| `status=failed` | Returns 0 persisted records honestly | Returns empty queryset (`CalculationHistory.objects.none()` & `EnergyCard.objects.none()`) | **PASS** |
| `appliance_id` / `category_id` | Match records containing appliance/category in snapshot JSON | `_matching_calc_ids_for_appliance_filters` (`analytics_service.py:247-278`) ONLY reads `CalculationHistory.appliances` and ignores `calculation_details.energy.appliances`, unlike `get_appliances_analytics` (`lines 620-623`). Evidence: `5_FILTER_APPLIANCE_ID_CALCS` returned `1` instead of `2`. | **PARTIAL** |
| Filters on `EnergyCard` KPIs | Respect all active filters per `kpi-definitions.md` line 3 | `get_filtered_energy_cards_qs` (`analytics_service.py:323-351`) ignores `system_type`, `category_id`, and `appliance_id`. Evidence: `2_HYBRID_ENERGY_CARDS` returned `1` even when `system_type=hybrid` had `0` EnergyCards. | **PARTIAL** |
| Filters on `trends/` `new_calculator_users` | Respect all active filters | `get_trends_analytics` (`analytics_service.py:541-563`) ignores all non-date filters for `new_calculator_users`. Evidence: `6_TRENDS_HYBRID` returned `1` for an `off_grid`-only user. | **PARTIAL** |
