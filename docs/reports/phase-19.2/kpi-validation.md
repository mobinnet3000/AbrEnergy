# Phase 19.2 — KPI Validation Report

## 1. Overview & Geography KPI Parity
All 12 Overview KPIs and Geography averages were re-verified after fixing F-01 and F-02:

| Metric | Overview (`overview/`) | Geography (`geography/`) | Zero / Null Handling | Status |
| :--- | :--- | :--- | :--- | :---: |
| `total_calculations` | `Count("id")` | `Count("id")` per city/province/zone | `0` when empty | **PASS** |
| `successful_calculations` | `Count("id")` | — | `0` when empty | **PASS** |
| `failed_calculations` | `UNAVAILABLE` (`null`) | — | Honest `UNAVAILABLE` | **PASS** |
| `completion_rate` | `UNAVAILABLE` (`null`) | — | Honest `UNAVAILABLE` | **PASS** |
| `registered_calculator_users` | `Count("user_id", distinct=True, filter=Q(user_id__isnull=False))` | — | `0` when none | **PASS** |
| `active_calculator_users` | `Count("user_id", distinct=True, ...)` + `anonymous_sessions_count` | — | `0` when none | **PASS** |
| `avg_daily_consumption_wh` | `Avg("daily_consumption", filter=Q(daily_consumption__gt=0)) * 1000` | `sum(city_avg * valid_kwh_count) / sum(valid_kwh_count) * 1000` | `null` when `valid_kwh_count == 0` | **PASS** |
| `avg_pv_capacity_kw` | `Avg("panel_capacity", filter=Q(panel_capacity__gt=0))` | `sum(city_avg * valid_pv_count) / sum(valid_pv_count)` | `null` when `valid_pv_count == 0` | **PASS** |
| `avg_panel_count` | `Avg("panel_count", filter=Q(panel_count__gt=0))` | `sum(city_avg * valid_panel_count) / sum(valid_panel_count)` | `null` when `valid_panel_count == 0` | **PASS** |
| `avg_battery_capacity_ah` | `Avg("battery_capacity", filter=Q(battery_capacity__gt=0))` | — | `null` when none `> 0` | **PASS** |
| `energy_cards_created` | `Count("id")` on `get_filtered_energy_cards_qs` | — | Respects all 11 filters; `0` when none | **PASS** |
| `energy_cards_public` | `Count("id", filter=Q(is_public=True))` on `get_filtered_energy_cards_qs` | — | Respects all 11 filters; `0` when none | **PASS** |

## 2. F-01 Audit Scenario Verification
- Fixture:
  - Tehran: `9.00 kWh` (`9000 Wh`), `2.00 kW`, `4` panels
  - Shahriar (same province & zone): `5.00 kWh` (`5000 Wh`), `1.00 kW`, `2` panels + `0.00 kWh`, `0.00 kW`, `0` panels
- Manual expectation across valid (`> 0`) records (`n = 2`, while `calculations_count = 3`):
  - `avg_daily_consumption_wh = (9000 + 5000) / 2 = 7000.0`
  - `avg_pv_capacity_kw = (2.0 + 1.0) / 2 = 1.5`
  - `avg_panel_count = (4 + 2) / 2 = 3.0`
- Observed after fix on `/geography/` (`by_province` & `by_zone`) and `/overview/`:
  - Both returned `7000.0`, `1.5`, `3.0` (`calculations_count = 3`).
- All-zero fixture (`Semnan`): returned `calculations_count = 1`, `avg_daily_consumption_wh = null`, `avg_pv_capacity_kw = null`, `avg_panel_count = null`.
- Independent per-metric counts (`Yazd` + `Ardakan`): verified each metric weights strictly by its own `valid_*_count`.
