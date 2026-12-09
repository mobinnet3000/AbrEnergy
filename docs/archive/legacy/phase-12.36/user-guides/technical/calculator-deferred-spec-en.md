# Solar Calculator — Current State & Deferred Client Requirements (PENDING CLIENT INPUT)

> [!CAUTION]
> **Calculation Engine Intentionally Deferred:**
> The client has not yet provided official engineering formulas, coefficients, tariffs, or technical specifications. In strict compliance with phase rules, **no formulas were invented or altered**, and this document records only the verified current state and pending client requirements.

---

## 1. Current Implemented Behavior

- **Inspected Source Files:**
  - Backend: [calculator.py](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/AbrEnergy/apps/calculator/calculator.py), [models.py](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/AbrEnergy/apps/calculator/models.py), [views/calculator.py](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/AbrEnergy/apps/calculator/api/v1/views/calculator.py), [serializers/calculator.py](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/AbrEnergy/apps/calculator/api/v1/serializers/calculator.py)
  - Frontend: [calculator/page.tsx](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/abr-energy-frontend/src/app/%5Blocale%5D/(public)/calculator/page.tsx), [dashboard/calculations/page.tsx](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/abr-energy-frontend/src/app/%5Blocale%5D/dashboard/calculations/page.tsx)

### 1.1 Current Inputs (`CalculatorInputSerializer`)
| Input Field | Type & Constraint | UI Default | Current Validation |
|---|---|---|---|
| `daily_consumption` | `Decimal(10, 2)` (> 0) | `30` (kWh/day) | Must be > 0 |
| `city` | `CharField(max_length=100)` | `"Tehran"` | Free-text; not used in calculation formula |
| `irradiation` | `Decimal(5, 2)` (> 0) | `5` (kWh/m²/day) | Manually entered; no city irradiation lookup table |
| `battery_type` | `lead_acid`, `lithium`, `tubular` | `"lithium"` | Maps to placeholder DoD (`0.50`, `0.90`, `0.70`) |
| `system_type` | `on_grid`, `off_grid`, `hybrid` | `"off_grid"` | **Ignored by current calculation function** |

### 1.2 Current Outputs (`calculate_off_grid` & `CalculationHistory`)
- `panel_capacity` (kW)
- `panel_count` (integer; based on placeholder 550 W panel)
- `battery_capacity` (Ah; fixed 48 V bank assumption)
- `inverter_power` (kW; fixed 1.25 safety factor)
- `estimated_cost` (IRR; hardcoded placeholder unit prices)
- `roi_years` (years; hardcoded 800 IRR/kWh electricity rate)

---

## 2. Current Implementation Limitations

1. **No Differentiation by `system_type`:** `POST /api/v1/calculator/off-grid/` always calls `calculate_off_grid`, computing and charging for batteries even when `on_grid` or `hybrid` is selected.
2. **Hardcoded Placeholder Constants & Prices:** `PANEL_STANDARDC_POWER = 550`, `PANEL_EFFICIENCY = 0.85`, `COST_PER_KW_PANEL = 15,000,000`, `COST_PER_KWH_BATTERY = 5,000,000`, `COST_PER_KW_INVERTER = 8,000,000`, and `ELECTRICITY_RATE_IRR = 800` are development placeholders and **must not** be used for real commercial quotes.
3. **No City Solar Irradiation Database:** `city` is stored in history only and does not populate or adjust `irradiation`.
4. **Currency Formatting Bug in Customer Dashboard:** `/fa/dashboard/calculations` formats `estimated_cost` using `USD` (`$`), whereas the backend stores `IRR`.
5. **Missing Engineering Boundaries:** No days-of-autonomy, temperature derating, phase (single/three-phase), roof area, or min/max boundary validations.

---

## 3. Structured Checklist of Requirements Needed from Client (**PENDING CLIENT INPUT**)

| # | Category | Specific Information Required from Client | Status |
|:---:|---|---|---|
| 1 | **Official Formulas per System Type** | Exact mathematical equations for `off_grid`, `on_grid`, and `hybrid` sizing | **PENDING CLIENT INPUT** |
| 2 | **Required Input Parameters** | Full input list per mode (daily/monthly kWh, tariff category, days of autonomy, voltage/phase, roof area) | **PENDING CLIENT INPUT** |
| 3 | **Output Definitions** | Exact outputs per system type (kWp, panel specs, battery kWh/Ah, inverter kW/kVA, annual yield, CO₂ savings, cost, ROI) | **PENDING CLIENT INPUT** |
| 4 | **Units & Conversions** | Currency (IRR/Toman/USD), energy/power units, and localization rules | **PENDING CLIENT INPUT** |
| 5 | **Coefficients & Constants** | Performance Ratio (PR), inverter/cable losses, DoD per battery chemistry, safety factors, Iranian city PSH/irradiation table | **PENDING CLIENT INPUT** |
| 6 | **Pricing & Tariff Source** | Whether unit costs are admin-configurable in CMS/products or fixed tables, plus official feed-in/grid electricity tariffs | **PENDING CLIENT INPUT** |
| 7 | **Rounding Rules** | Ceiling/rounding behavior for panel count, standard inverter/battery step sizes, decimal precision | **PENDING CLIENT INPUT** |
| 8 | **Boundary Conditions & Validation** | Min/max valid consumption, irradiation, and capacity thresholds plus user warnings | **PENDING CLIENT INPUT** |
| 9 | **Product Recommendations** | Whether calculated sizing should link to matching `Product` / package records | **PENDING CLIENT INPUT** |
| 10 | **Reference Test Cases** | 5–10 verified input/output golden test cases signed off by the client's engineering team | **PENDING CLIENT INPUT** |
