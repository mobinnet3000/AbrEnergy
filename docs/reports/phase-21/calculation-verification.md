# Phase 21 — Calculation Engine & Geography PSH Verification

## 1. Approved Formulas Audited
Inspected `AbrEnergy/apps/calculator/services.py` and `abr-energy-frontend/src/`:
- **Daily Energy:** `E = sum(power_w × quantity × usage_hours)` (Wh/day)
- **PV Array Sizing:** `P = E / (PSH × 0.76)` (W)
- **Panel Count:** `N = ceil(P / panel_w)`
- **Actual Array Capacity:** `P_actual = N × panel_w` (W)
- **Battery Capacity:** `B = (1.25 × E × D) / V` (Ah), where `V = 48` (lithium) and `V = 12` (lead_acid)
- **Server-Authoritative:** Frontend contains zero fallback calculation formulas; all sizing values come from the backend API.
- **Out-of-scope features:** Confirmed NOT active in `services.py` (`calculate_solar_system` does not compute inverter surge, physical battery count, on-grid/hybrid formulas, ROI, or fabricated CO₂/tree counts; `environmental.py` returns `available=False` when no verified factor exists).

## 2. Independent Test Vectors (`services.py`)

| Vector | Inputs (`E`, `PSH`, `D`, `Battery`, `Panel W`) | Expected (`P`, `N`, `P_actual`, `B`, `V`) | Actual (`services.py`) | Status |
|---|---|---|---|---|
| `V1_standard_lithium_620w` | `4320`, `5.0`, `1`, `lithium`, `620` | `P=1136.84`, `N=2`, `P_actual=1240.00`, `B=112.50`, `V=48` | Exact match | **PASS** |
| `V2_lead_acid_2days_550w` | `4320`, `5.0`, `2`, `lead_acid`, `550` | `P=1136.84`, `N=3`, `P_actual=1650.00`, `B=900.00`, `V=12` | Exact match | **PASS** |
| `V3_exact_panel_boundary` | `2356`, `5.0`, `1`, `lithium`, `620` | `P=620.00`, `N=1`, `P_actual=620.00`, `B=61.35`, `V=48` | Exact match | **PASS** |
| `V4_just_above_panel_boundary` | `2356.01`, `5.0`, `1`, `lithium`, `620` | `P=620.00`, `N=2`, `P_actual=1240.00`, `B=61.35`, `V=48` | Exact match | **PASS** |
| `V5_large_load_khorshidi` | `500000`, `7.0`, `3`, `lithium`, `620` | `P=93984.96`, `N=152`, `P_actual=94240.00`, `B=39062.50`, `V=48` | Exact match | **PASS** |

## 3. Invalid & Boundary Input Validation
All 10 invalid cases (`zero_power`, `negative_power`, `zero_qty`, `zero_hours`, `over_24_hours`, `empty_appliances`, `zero_psh`, `negative_psh`, `zero_days`, `invalid_battery`) raised `ValueError` as expected.

## 4. Geography & PSH Boundaries (`psh_zones.py` & `psh-zones.ts`)
- Source file `E:\Ilia Jamali\prog\abar\calculator\Iran-Cities - PSH.xlsx`: **1123 rows**, **31 provinces**, **1123 unique (province, city) pairs**, **0 invalid PSH rows**, PSH range `3.78`–`6.94`.
- Zone distribution: `zone_1` (Ray, `< 5.5`): 164 | `zone_2` (Flare, `5.5 <= PSH < 6.0`): 183 | `zone_3` (Taban, `6.0 <= PSH <= 6.5`): 511 | `zone_4` (Khorshidi, `> 6.5`): 265.
- Exact boundary tests (`5.49` -> `zone_1`/`#2EC4B6`, `5.50` -> `zone_2`/`#3AB6FF`, `5.99` -> `zone_2`/`#3AB6FF`, `6.00` -> `zone_3`/`#FF006E`, `6.50` -> `zone_3`/`#FF006E`, `6.51` -> `zone_4`/`#FB5607`) all matched 100%.

**Evidence:** [phase21-audit-results.json](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-21/evidence/phase21-audit-results.json)

## 5. Verdict
**PASS**
