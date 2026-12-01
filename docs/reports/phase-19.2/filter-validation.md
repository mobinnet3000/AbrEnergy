# Phase 19.2 — Filter Validation Report

## 1. Unified Filter Matrix (`AnalyticsFilterParams`)

| Filter | `CalculationHistory` (`get_filtered_calculations_qs`) | `EnergyCard` (`get_filtered_energy_cards_qs`) | `trends` `new_calculator_users` | Excel Export (`build_analytics_excel`) | Status |
| :--- | :--- | :--- | :--- | :--- | :---: |
| `start_date` / `end_date` | `CalculationHistory.created_at` in `Asia/Tehran` | `EnergyCard.created_at` in `Asia/Tehran` | Intersects global first calc with `calc_qs` | Identical via service calls | **PASS** |
| `province_id` | Resolved `City` `name`/`name_en` (`city__iexact`) | Resolved `City` `name`/`name_en` (`city__iexact`) | Applied via `calc_qs` | Identical | **PASS** |
| `city_id` | Resolved `City` `name`/`name_en` (`city__iexact`) | Resolved `City` `name`/`name_en` (`city__iexact`) | Applied via `calc_qs` | Identical | **PASS** |
| `zone_id` | Resolved `City` `name`/`name_en` (`city__iexact`) | Resolved `City` `name`/`name_en` (`city__iexact`) | Applied via `calc_qs` | Identical | **PASS** |
| `category_id` | `_matching_calc_ids_for_appliance_filters` (both paths + snapshot/variant resolution) | Scoped via `calculation_id__in` matched `CalculationHistory` IDs | Applied via `calc_qs` | Identical | **PASS** |
| `appliance_id` | `_matching_calc_ids_for_appliance_filters` (both paths + variant resolution) | Scoped via `calculation_id__in` matched `CalculationHistory` IDs | Applied via `calc_qs` | Identical | **PASS** |
| `panel_model` | `calculation_details__solar__panel_model_name__iexact` | `panel_model_name__iexact` | Applied via `calc_qs` | Identical | **PASS** |
| `system_type` | `system_type` exact match | `calculation__system_type` exact match | Applied via `calc_qs` | Identical | **PASS** |
| `battery_type` | `battery_type` exact match | `battery_type` exact match | Applied via `calc_qs` | Identical | **PASS** |
| `status` | `all`/`success` vs `failed` -> `none()` | `all`/`success` vs `failed` -> `none()` | `failed` -> `0` everywhere | Identical | **PASS** |

## 2. F-02 & F-03 Edge Cases Verified
- **EnergyCard with `calculation=None`**: Excluded when `system_type`, `appliance_id`, or `category_id` is active; included when only card-level filters (date, city, battery_type, panel_model) apply.
- **No Duplicate EnergyCards**: `EnergyCard.calculation` is a Many-to-One FK and `get_filtered_energy_cards_qs` returns `.distinct()`.
- **Both Snapshot Paths (`F-03`)**:
  1. `CalculationHistory.appliances` only -> matched.
  2. `calculation_details.energy.appliances` only (`appliances=[]`) -> matched.
  3. Both paths present + duplicate entries inside the same calculation -> calculation counted once (`total_calculations = 1` per calculation, no duplicate rows).
  4. Variant-only snapshot (missing `appliance_id`) -> resolved via `ApplianceVariant` to parent `appliance_id` and `category_id`.
  5. Snapshot with explicit `category_id` or `appliance_id` + mutated catalog -> historical snapshot takes precedence over later catalog changes.
  6. Invalid/non-UUID `variant_id` without `appliance_id` -> safely ignored without error.
