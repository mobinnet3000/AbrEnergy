# AbarEnergy Solar Calculator: Formula & Coefficient Inventory (Phase 13)

This document provides a comprehensive inventory of all mathematical formulas, engineering relationships, fixed coefficients, and mapping rules implemented in Phase 13 of the **AbarEnergy** Solar Calculator.

---

## 1. Formula Inventory Table

| ID | Formula Name | Mathematical Expression | Source / Authority | Code Location | Status |
|:---:|:---|:---|:---|:---|:---:|
| **F-01** | Individual Appliance Energy | $E_i = P_i \times Q_i \times H_i$ | Explicit Owner Requirement | `apps.calculator.services.calculate_appliance_energy` | **Implemented** |
| **F-02** | Total Daily Energy Consumption | $E = \sum_{i=1}^N E_i$ | Explicit Owner Requirement | `apps.calculator.services.calculate_total_daily_energy` | **Implemented** |
| **F-03** | Total Energy in Kilowatt-Hours | $E_{\text{kWh}} = \frac{E}{1000}$ | Standard Metric Conversion | `apps.calculator.services.calculate_total_daily_energy` | **Implemented** |
| **F-04** | Solar Panel Array Capacity | $P = \frac{E}{\text{PSH} \times 0.76}$ | Explicit Owner Requirement | `apps.calculator.services.calculate_solar_panel_capacity` | **Implemented** |
| **F-05** | Solar Array Capacity in Kilowatts | $P_{\text{kW}} = \frac{P}{1000}$ | Standard Metric Conversion | `apps.calculator.services.calculate_solar_panel_capacity` | **Implemented** |
| **F-06** | Battery Bank Capacity | $B(\text{Ah}) = \frac{1.25 \times E \times D}{V}$ | Explicit Owner Requirement | `apps.calculator.services.calculate_battery_capacity` | **Implemented** |
| **F-07** | Battery Bank Nominal Energy | $E_{\text{battery, Wh}} = 1.25 \times E \times D$ | Mathematical Equivalent ($B \times V$) | `apps.calculator.services.calculate_battery_capacity` | **Implemented** |
| **F-08** | Battery Energy in Kilowatt-Hours | $E_{\text{battery, kWh}} = \frac{E_{\text{battery, Wh}}}{1000}$ | Standard Metric Conversion | `apps.calculator.services.calculate_battery_capacity` | **Implemented** |

---

## 2. Coefficient & Parameter Inventory

| Parameter / Coefficient | Symbolic Notation | Numerical Value | Applied Unit | Origin / Description | Engineering Meaning |
|:---|:---:|:---:|:---:|:---|:---|
| **Solar Derating Factor** | $k_{\text{solar}}$ | `0.76` | Dimensionless | Explicitly mandated by project owner | Represents overall system performance ratio (PR), wiring losses, inverter derating, soiling, and temperature losses. |
| **Battery Sizing Reserve Factor** | $k_{\text{battery}}$ | `1.25` | Dimensionless | Explicitly mandated by project owner | Safety margin and reciprocal of usable depth of discharge (DoD) reserve factor. |
| **Lithium Nominal Voltage** | $V_{\text{lithium}}$ | `48` | Volts ($\text{V}$) | Explicitly mandated by project owner | System bus voltage assigned automatically when Lithium battery chemistry is selected. |
| **Lead-Acid Nominal Voltage** | $V_{\text{lead\_acid}}$ | `12` | Volts ($\text{V}$) | Explicitly mandated by project owner | System bus voltage assigned automatically when Lead-Acid battery chemistry is selected. |

---

## 3. Strict Boundary Rules

1. **No Formula Modification**: Neither the coefficients ($0.76$, $1.25$) nor the structure of formulas $P = E / (\text{PSH} \times 0.76)$ and $B = (1.25 \times E \times D) / V$ may be altered, substituted, or combined with third-party empirical formulas.
2. **Strict Voltage Coupling**: Voltage is never a free-text input. Selecting `lithium` irrevocably sets $V = 48\text{ V}$. Selecting `lead_acid` irrevocably sets $V = 12\text{ V}$.
3. **No Default Geographic PSH Tables**: The application does not guess or interpolate PSH values for Iranian cities. Users must enter PSH explicitly until an authoritative meteorological dataset is formally approved and provided by the owner.

---

## 4. Verification Test Cases (Golden Matrix)

The following test cases serve as mathematical reference points, verified by the automated test suite in `apps/calculator/tests/test_engineering_calculator.py`:

### Test Case 1: Standard Residential Load (Lithium)
- **Appliances**:
  - Refrigerator: $150\text{ W} \times 1 \times 24\text{ h} = 3,600\text{ Wh/day}$
  - LED Lights: $15\text{ W} \times 8 \times 6\text{ h} = 720\text{ Wh/day}$
  - Television: $80\text{ W} \times 1 \times 5\text{ h} = 400\text{ Wh/day}$
  - Water Pump: $550\text{ W} \times 1 \times 1\text{ h} = 550\text{ Wh/day}$
- **Total Load ($E$)**: $5,270.00\text{ Wh/day}$ ($5.27\text{ kWh/day}$)
- **Solar Sizing Input**: $\text{PSH} = 5.0\text{ h/day}$
  $$P = \frac{5,270}{5.0 \times 0.76} = \frac{5,270}{3.8} = 1,386.84\text{ Watts} \quad (1.39\text{ kW})$$
- **Battery Sizing Input**: Chemistry = Lithium ($V = 48\text{ V}$), Autonomy $D = 1.0\text{ day}$
  $$B = \frac{1.25 \times 5,270 \times 1.0}{48} = \frac{6,587.5}{48} = 137.24\text{ Ah}$$
  Nominal Stored Energy: $6.59\text{ kWh}$

### Test Case 2: Same Load with Lead-Acid Battery
- **Total Load ($E$)**: $5,270.00\text{ Wh/day}$
- **Battery Sizing Input**: Chemistry = Lead-Acid ($V = 12\text{ V}$), Autonomy $D = 1.0\text{ day}$
  $$B = \frac{1.25 \times 5,270 \times 1.0}{12} = \frac{6,587.5}{12} = 548.96\text{ Ah}$$
  Capacity Ratio: $\frac{548.96}{137.24} = 4.00$ (exactly $48 / 12 = 4$).
