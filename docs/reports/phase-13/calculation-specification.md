# AbarEnergy Solar Calculator: Engineering Calculation Specification (Phase 13)

## 1. Executive Summary & Purpose

This specification defines the authoritative engineering logic, mathematical formulas, variable scopes, unit systems, rounding rules, validation constraints, and architectural boundaries implemented for Phase 13 of the **AbarEnergy** platform.

The calculation engine serves as the single source of truth across the platform. Calculations are centralized within the backend (`apps.calculator.services`), ensuring that the frontend displays authoritative backend-derived results without competing or diverged calculation logic.

---

## 2. Mathematical Formulations & Unit Definitions

### 2.1 Appliance Load Calculation & Daily Energy Consumption

Each electrical consumer item $i \in \{1, \dots, N\}$ entered by the user is defined by:
- $P_i$: Power rating in Watts ($\text{W}$).
- $Q_i$: Quantity of identical appliances (integer, $Q_i \ge 1$).
- $H_i$: Daily usage duration in hours per day ($\text{h/day}$, $0 < H_i \le 24$).

The individual appliance daily energy consumption $E_i$ is computed as:
$$E_i = P_i \times Q_i \times H_i \quad [\text{Wh/day}]$$

The total daily energy consumption of the facility/site ($E$) is the aggregate sum of all active appliance loads:
$$E = \sum_{i=1}^{N} E_i = \sum_{i=1}^{N} (P_i \times Q_i \times H_i) \quad [\text{Wh/day}]$$

In kilowatt-hours per day:
$$E_{\text{kWh}} = \frac{E}{1000} \quad [\text{kWh/day}]$$

#### Provisional Interpretation & Unit Assumption:
- **Unit**: Watt-hours per day ($\text{Wh/day}$).
- **Assumption**: The usage hours input represents average daily operating time over a standard 24-hour cycle. This provisional interpretation is documented pending final owner confirmation.

---

### 2.2 Solar Panel Array Capacity Calculation

The required solar photovoltaic array capacity ($P$) is sized using the formula explicitly provided by the project owner:
$$P = \frac{E}{\text{PSH} \times 0.76} \quad [\text{Watts}]$$

Where:
- $P$: Required total DC capacity of the solar array in Watts ($\text{W}$).
- $E$: Total daily energy consumption in Watt-hours per day ($\text{Wh/day}$).
- $\text{PSH}$: Daily Peak Sun Hours in hours per day ($\text{h/day}$).
- $0.76$: Owner-mandated system derating and performance coefficient (accounting for balance-of-system losses, dust/soiling, temperature derating, and inverter conversion).

In kilowatts peak:
$$P_{\text{kW}} = \frac{P}{1000} \quad [\text{kW}]$$

#### Dimensional Consistency Verification:
$$\frac{[\text{Wh/day}]}{[\text{h/day}] \times [-]} = \frac{\text{W} \cdot \text{h}}{\text{h}} = \text{Watts} \quad (\text{W})$$
The dimensional derivation confirms that with $E$ in $\text{Wh/day}$ and $\text{PSH}$ in $\text{h/day}$, the result $P$ is expressed directly in Watts ($\text{W}$).

#### Constraints & Business Rules:
- The coefficient $0.76$ is fixed and owner-mandated. It must not be modified or substituted.
- $\text{PSH}$ must be provided as a validated user input ($PSH > 0$). Default or invented location-based PSH tables are explicitly prohibited until officially provided by the owner.

---

### 2.3 Battery Storage Capacity Calculation

The required energy storage capacity ($B$) is sized using the formula explicitly provided by the project owner:
$$B(\text{Ah}) = \frac{1.25 \times E \times D}{V} \quad [\text{Ampere-hours}]$$

Where:
- $B$: Required battery bank capacity in Ampere-hours ($\text{Ah}$).
- $E$: Total daily energy consumption in Watt-hours per day ($\text{Wh/day}$).
- $D$: Required battery autonomy duration in days ($D > 0$).
- $V$: Nominal DC system voltage in Volts ($\text{V}$), determined strictly by the selected battery chemistry:
  - **Lithium battery (`lithium`)**: $V = 48\text{ V}$
  - **Lead-acid battery (`lead_acid`)**: $V = 12\text{ V}$
- $1.25$: Fixed coefficient explicitly provided by the project owner (representing safety margin and depth-of-discharge reserve).

Nominal stored energy of the battery bank:
$$E_{\text{battery, Wh}} = B \times V = 1.25 \times E \times D \quad [\text{Wh}]$$
$$E_{\text{battery, kWh}} = \frac{E_{\text{battery, Wh}}}{1000} \quad [\text{kWh}]$$

#### Dimensional Consistency Verification:
$$\frac{[-] \times [\text{Wh/day}] \times [\text{days}]}{[\text{V}]} = \frac{\text{W} \cdot \text{h}}{\text{V}} = \frac{\text{V} \cdot \text{A} \cdot \text{h}}{\text{V}} = \text{Ah} \quad (\text{Ampere-hours})$$

#### Constraints & Chemistry-Voltage Mapping:
- The selection of battery chemistry determines the system voltage $V$:
  - Lithium $\rightarrow 48\text{ V}$
  - Lead-acid $\rightarrow 12\text{ V}$
- The implementation does not permit overriding this mapping or calculating with alternate voltages without explicit owner approval.
- Treating $E$ as $\text{Wh/day}$ and $D$ as days is a provisional interpretation requiring formal owner confirmation.

---

## 3. Data Flow & Architectural Boundaries

```
[ Frontend: React / Next.js Client ]
  │
  │  (1) Real-time client preview of appliance load summation (Wh/day)
  │  (2) Form validation: P > 0, Q >= 1, 0 < H <= 24, PSH > 0, D > 0
  │  (3) Battery chemistry selection (locks nominal voltage to 48V or 12V)
  ▼
[ HTTP POST /api/v1/calculator/calculate/ ]
  │
  ▼
[ Django Backend: apps.calculator ]
  ├── serializers.py: SolarEngineeringCalculateSerializer
  │     └── Validates data boundaries, schema typing, positive constraints
  ├── services.py: calculate_solar_system
  │     ├── calculate_appliance_energy (Decimal arithmetic)
  │     ├── calculate_total_daily_energy
  │     ├── calculate_solar_panel_capacity (P = E / (PSH * 0.76))
  │     └── calculate_battery_capacity (B = 1.25 * E * D / V)
  ├── pdf_service.py: generate_calculation_pdf (ReportLab + ArabicReshaper + Python-Bidi)
  └── models.py: CalculationHistory (Audit trail, optional persistence)
```

---

## 4. Arithmetic Precision & Rounding Rules

1. **Internal Arithmetic**: All calculations in `services.py` utilize Python's `decimal.Decimal` module to prevent IEEE-754 floating-point inaccuracies.
2. **Rounding Method**: Decimal values are quantized to two decimal places using `ROUND_HALF_UP` (`Decimal("0.01")`).
3. **Display Rounding**:
   - Total Energy $E$: displayed in $\text{Wh/day}$ with integer thousands separators, and in $\text{kWh/day}$ to 2 decimal places.
   - Solar Array Capacity $P$: displayed in Watts ($\text{W}$) with 2 decimal places, and in $\text{kW}$ to 2 decimal places.
   - Battery Capacity $B$: displayed in $\text{Ah}$ to 2 decimal places, with nominal energy in $\text{kWh}$ to 2 decimal places.

---

## 5. Input Validation Matrix

| Field | Type | Min | Max | Allowed Values | Error Action |
|---|---|---|---|---|---|
| `appliance.name` | String | 1 char | 100 chars | Non-empty | Default to "Appliance $i$" or reject |
| `appliance.power_w` | Decimal | 0.01 | 100,000 | > 0 | Raise `ValueError` / 400 Bad Request |
| `appliance.quantity` | Integer | 1 | 1,000 | $\ge 1$ | Raise `ValueError` / 400 Bad Request |
| `appliance.usage_hours` | Decimal | 0.01 | 24.00 | $0 < H \le 24$ | Raise `ValueError` / 400 Bad Request |
| `psh` | Decimal | 0.01 | 24.00 | > 0 | Raise `ValueError` / 400 Bad Request |
| `autonomy_days` | Decimal | 0.01 | 30.00 | > 0 | Raise `ValueError` / 400 Bad Request |
| `battery_type` | String | - | - | `"lithium"`, `"lead_acid"` | Raise `ValueError` / 400 Bad Request |

---

## 6. Output Schema & API Contract

### Request: `POST /api/v1/calculator/calculate/`
```json
{
  "appliances": [
    { "name": "Refrigerator", "power_w": 150.0, "quantity": 1, "usage_hours": 24.0 },
    { "name": "LED Lighting", "power_w": 15.0, "quantity": 8, "usage_hours": 6.0 }
  ],
  "psh": 5.0,
  "autonomy_days": 1.0,
  "battery_type": "lithium",
  "save_history": false
}
```

### Response (200 OK):
```json
{
  "success": true,
  "energy": {
    "total_energy_wh": 4320.0,
    "total_energy_kwh": 4.32,
    "unit": "Wh/day",
    "appliances": [
      {
        "name": "Refrigerator",
        "power_w": 150.0,
        "quantity": 1,
        "usage_hours": 24.0,
        "energy_wh": 3600.0,
        "energy_kwh": 3.6
      },
      {
        "name": "LED Lighting",
        "power_w": 15.0,
        "quantity": 8,
        "usage_hours": 6.0,
        "energy_wh": 720.0,
        "energy_kwh": 0.72
      }
    ]
  },
  "solar": {
    "formula": "P = E / (PSH × 0.76)",
    "coefficient": 0.76,
    "psh": 5.0,
    "required_panel_power_w": 1136.84,
    "required_panel_power_kw": 1.14,
    "breakdown": "P = 4320.00 Wh/day / (5.00 h/day × 0.76) = 1136.84 W (1.14 kW)"
  },
  "battery": {
    "formula": "B(Ah) = (1.25 × E × D) / V",
    "coefficient": 1.25,
    "battery_type": "lithium",
    "nominal_voltage_v": 48,
    "autonomy_days": 1.0,
    "battery_capacity_ah": 112.5,
    "battery_energy_wh": 5400.0,
    "battery_energy_kwh": 5.4,
    "breakdown": "B = (1.25 × 4320.00 Wh/day × 1.00 days) / 48 V = 112.50 Ah (5.40 kWh)"
  },
  "assumptions": [
    "Appliance energy is interpreted as daily consumption in Wh/day based on usage hours.",
    "Autonomy duration D is interpreted in full or partial days.",
    "Solar array sizing uses owner formula P = E / (PSH × 0.76) with P in Watts.",
    "Nominal system voltage is strictly 48 V for Lithium and 12 V for Lead-acid.",
    "Engineering calculations are based on provisional owner rules pending final sign-off."
  ],
  "history_id": null
}
```
