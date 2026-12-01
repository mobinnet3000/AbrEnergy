# Phase 19.1 — KPI Validation Report

## 1. Scope & Reference
All 12 KPIs defined in `docs/reports/phase-19/kpi-definitions.md` were audited against:
- `AbrEnergy/apps/calculator/analytics_service.py` (`_aggregate_overview_metrics`, `get_overview_analytics`, `get_trends_analytics`, `get_appliances_analytics`, `get_geography_analytics`, `get_capacity_analytics`)
- `AbrEnergy/apps/calculator/models.py` (`CalculationHistory`, `EnergyCard`)
- Independent fixture verification (`docs/reports/phase-19.1/evidence/audit-verification-output.txt`)

## 2. KPI Matrix & Verification Results

| # | KPI Key | Data Source & Fields | Query / Aggregation | Null / Zero / Empty Handling | Previous Period Delta | Status |
| :-: | :--- | :--- | :--- | :--- | :--- | :---: |
| 1 | `total_calculations` | `CalculationHistory.id` | `Count("id")` | `0` when empty | Computed when `start_date` & `end_date` set; `delta_pct` when `prev > 0` | **PASS** |
| 2 | `successful_calculations` | `CalculationHistory.id` | `Count("id")` (all persisted records are completed) | `0` when empty | Same as above | **PASS** |
| 3 | `failed_calculations` | None (not persisted) | Hardcoded `UNAVAILABLE` | `value: null`, `status: "UNAVAILABLE"` | Not shown | **PASS** |
| 4 | `completion_rate` | None (denominator missing) | Hardcoded `UNAVAILABLE` | `value: null`, `status: "UNAVAILABLE"` | Not shown | **PASS** |
| 5 | `registered_calculator_users` | `CalculationHistory.user_id` | `Count("user_id", distinct=True, filter=Q(user_id__isnull=False))` | `0` when none | Computed when `prev > 0` | **PASS** |
| 6 | `active_calculator_users` | `CalculationHistory.user_id`, `session_id` | `Count("user_id", distinct=True, ...)` + `anonymous_sessions_count` (`user_id__isnull=True, session_id__isnull=False`) | `0` when none | Computed when `prev > 0` | **PASS** |
| 7 | `avg_daily_consumption_wh` | `CalculationHistory.daily_consumption` (kWh) | `Avg("daily_consumption", filter=Q(daily_consumption__gt=0)) * 1000.0` | `null` if no `> 0` records | Computed when `prev > 0` | **PASS** |
| 8 | `avg_pv_capacity_kw` | `CalculationHistory.panel_capacity` (kW) | `Avg("panel_capacity", filter=Q(panel_capacity__gt=0))` | `null` if no `> 0` records | Computed when `prev > 0` | **PASS** |
| 9 | `avg_panel_count` | `CalculationHistory.panel_count` | `Avg("panel_count", filter=Q(panel_count__gt=0))` | `null` if no `> 0` records | Computed when `prev > 0` | **PASS** |
| 10 | `avg_battery_capacity_ah` | `CalculationHistory.battery_capacity` (Ah) | `Avg("battery_capacity", filter=Q(battery_capacity__gt=0))` | `null` if no `> 0` records | Computed when `prev > 0` | **PASS** |
| 11 | `energy_cards_created` | `EnergyCard.id` | `Count("id")` on `get_filtered_energy_cards_qs` | `0` when none | Computed when `prev > 0` | **PARTIAL** |
| 12 | `energy_cards_public` | `EnergyCard.id` (`is_public=True`) | `Count("id", filter=Q(is_public=True))` | `0` when none | Computed when `prev > 0` | **PARTIAL** |

## 3. Additional Analytics Sections Checked

### 3.1 Trends (`get_trends_analytics`)
- **Daily/Weekly/Monthly zero-filling** in `Asia/Tehran`: **PASS**
- **`new_calculator_users` series** (`analytics_service.py:541-563`): **PARTIAL** — Queries `CalculationHistory.objects.filter(user__isnull=False)` globally without applying non-date filters (`province_id`, `city_id`, `zone_id`, `category_id`, `appliance_id`, `panel_model`, `system_type`, `battery_type`). Evidence: `6_TRENDS_HYBRID` returned `new_calculator_users: 1` even though the only `hybrid` calculation was anonymous (`user=None`).

### 3.2 Appliance Analytics (`get_appliances_analytics`)
- **Historical snapshot isolation**: **PASS** — Uses `CalculationHistory.appliances` (or fallback `calculation_details.energy.appliances`), unaffected by catalog mutations (`test_appliances_uses_historical_snapshot_not_mutated_catalog`).
- **Appliance double-counting prevention**: **PASS** — `seen_apps_in_calc` ensures `usage_count` counts distinct calculations.
- **Variant `usage_count` double-counting**: **PARTIAL** (`analytics_service.py:682-693`) — `variant_stats` lacks a `seen_variants_in_calc` set; if the same `variant_id` appears twice in a single calculation's `appliances` list, `usage_count` increments twice. Evidence: `4_APPLIANCES` showed `variant_usage[0].usage_count = 2` from a single calculation `c1`.
- **Category share & energy share**: **PASS** — Sums `energy_wh` (or `power_w * quantity * usage_hours`) and computes percentage against `total_energy_wh`.

### 3.3 Geography & Capacity Analytics
- **Unknown City / Unresolved Zone handling**: **PASS** — Blank/unrecognized cities map to `نامشخص` (`is_unknown: True`); unmapped zones map to `نامشخص / زون تاییدنشده` (`zone_status: "UNRESOLVED"`). No unverified guessing.
- **Geography weighted average bug when zero/null records exist**: **FAIL** (`analytics_service.py:785-809`) — `_merge_bucket` multiplies `avg_daily_kwh`, `avg_pv_kw`, and `avg_panel_count` by `cnt = row["calculations_count"]` (total records including `<= 0` records) instead of the count of `> 0` records. Evidence: `3_GEO_PROVINCE` returned `avg_daily_consumption_wh = 8000.0`, `avg_pv_capacity_kw = 1.67`, `avg_panel_count = 3.3` whereas the true averages (matching `overview/` on the exact same dataset) are `7000.0`, `1.5`, and `3.0`.
- **Capacity distributions & Recommended vs Installed distinction**: **PASS** — Distributions use `panel_capacity`, `panel_count`, `battery_capacity`, `nominal_voltage_v`, `panel_model_name`, `system_type`, `battery_type`, and represent recommended sizing.

## 4. Independent Fixture Evidence (`audit-verification-output.txt`)
- `1_OVERVIEW_TODAY`: `total_calculations=3`, `registered_calculator_users=1`, `anonymous_sessions_count=1`, `avg_daily_consumption_wh=7000.0` (delta `+40.0%` vs `5000.0`), `avg_pv_capacity_kw=1.5` (`+50.0%`), `avg_panel_count=3.0` (`+50.0%`), `avg_battery_capacity_ah=150.0` (`+50.0%`).
- `7_EMPTY_RANGE`: All counts `0`, all averages `null`, `delta_pct: null`, `failed_calculations` & `completion_rate` `UNAVAILABLE`.
