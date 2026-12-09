# Phase 20.5 — Engineering Validation

## Approved Formulas Verified (Unchanged)
| Parameter | Formula / Rule | Implementation | Status |
|---|---|---|---|
| Daily Energy (`E`) | `Σ (Power_W × Quantity × Usage_Hours)` | `services.py:calculate_total_daily_energy` | Verified (`Decimal`, `ROUND_HALF_UP`) |
| Solar Array Power (`P`) | `P = E / (PSH × 0.76)` | `services.py:calculate_solar_panel_capacity` | Verified (`0.76` unchanged) |
| Panel Count | `ceil(P / panel_rated_power_w)` | `services.py:calculate_panel_sizing` | Verified (`AE-620M` / catalog panels) |
| Actual Array Capacity | `Panel Count × panel_rated_power_w` | `services.py:calculate_panel_sizing` | Verified |
| Battery Capacity (`B`) | `B = (1.25 × E × D) / V` | `services.py:calculate_battery_capacity` | Verified (`1.25` unchanged) |
| Battery Nominal Voltage (`V`) | `Lithium = 48V`, `Lead-acid = 12V` | `services.py:BATTERY_NOMINAL_VOLTAGES` | Verified |
| Official PSH Zones | `Zone 1 (<5.5)`, `Zone 2 (5.5–5.99)`, `Zone 3 (6.0–6.5)`, `Zone 4 (>6.5)` | `psh_zones.py` & `psh-zones.ts` | Verified |

## Out-of-Scope / Unapproved Outputs Excluded
- Motor surge inverter sizing: Excluded from definitive results (documented in Engineering Boundaries notice).
- Physical battery cell count / series-parallel modeling: Excluded.
- On-Grid / Hybrid unapproved sizing, ROI, and CO₂/tree equivalents: Excluded from definitive engineering results.
