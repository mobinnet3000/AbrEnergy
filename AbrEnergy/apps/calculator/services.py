"""
AbarEnergy Solar Calculator Engineering Engine — Phase 13.

Authoritative calculation service implementing the explicit formulas and rules
provided by the project owner:

1. Electricity Consumption:
   Appliance Energy (Wh/day) = Power (W) × Quantity × Usage Hours (h/day)
   Total Energy E (Wh/day) = Sum of Appliance Energy
   Assumption: Usage hours represent average daily operation (Wh/day).

2. Solar Panel Capacity:
   P (W) = E / (PSH × 0.76)
   Where:
     P   = Required solar array capacity in Watts (W)
     E   = Total daily energy consumption in Wh/day
     PSH = Peak Sun Hours (h/day)
     0.76 = Owner-provided system derating / performance coefficient

3. Battery Capacity:
   B (Ah) = (1.25 × E × D) / V
   Where:
     B    = Required battery capacity in Ampere-hours (Ah)
     E    = Total daily energy consumption in Wh/day
     D    = Battery autonomy duration in days
     V    = Nominal battery voltage strictly determined by chemistry:
            - Lithium: 48 V
            - Lead-acid: 12 V
     1.25 = Fixed coefficient explicitly provided by project owner

All calculations use Decimal arithmetic for engineering precision.
"""

from decimal import Decimal, ROUND_HALF_UP
from typing import Any, Dict, List, Tuple


# Owner-mandated constants
SOLAR_PERFORMANCE_COEFFICIENT = Decimal("0.76")
BATTERY_SAFETY_COEFFICIENT = Decimal("1.25")

BATTERY_NOMINAL_VOLTAGES = {
    "lithium": Decimal("48"),
    "lead_acid": Decimal("12"),
}

TWO_PLACES = Decimal("0.01")


def to_decimal(val: Any) -> Decimal:
    """Convert input value safely to Decimal."""
    if isinstance(val, Decimal):
        return val
    return Decimal(str(val))


def quantize_2(val: Decimal) -> Decimal:
    """Round Decimal to 2 decimal places with ROUND_HALF_UP."""
    return val.quantize(TWO_PLACES, rounding=ROUND_HALF_UP)


def calculate_appliance_energy(
    power_w: Decimal,
    quantity: int | Decimal,
    usage_hours: Decimal,
) -> Decimal:
    """
    Calculate daily energy consumption for a single appliance entry.

    Formula:
        Appliance Energy (Wh/day) = Power (W) × Quantity × Usage Hours (h/day)

    Validation:
        power_w > 0
        quantity >= 1
        0 < usage_hours <= 24
    """
    power_dec = to_decimal(power_w)
    qty_dec = to_decimal(quantity)
    hours_dec = to_decimal(usage_hours)

    if power_dec <= Decimal("0"):
        raise ValueError("Appliance power must be greater than 0 Watts.")
    if qty_dec < Decimal("1"):
        raise ValueError("Appliance quantity must be at least 1.")
    if hours_dec <= Decimal("0") or hours_dec > Decimal("24"):
        raise ValueError("Daily usage hours must be between 0 and 24 hours.")

    energy_wh = power_dec * qty_dec * hours_dec
    return quantize_2(energy_wh)


def calculate_total_daily_energy(
    appliances: List[Dict[str, Any]],
) -> Dict[str, Any]:
    """
    Calculate energy consumption for a list of appliances and aggregate total.

    Returns:
        {
            "appliances": [
                {
                    "name": str,
                    "power_w": Decimal,
                    "quantity": int,
                    "usage_hours": Decimal,
                    "energy_wh": Decimal,
                    "energy_kwh": Decimal,
                },
                ...
            ],
            "total_energy_wh": Decimal,
            "total_energy_kwh": Decimal,
            "unit": "Wh/day",
        }
    """
    if not appliances:
        raise ValueError("At least one appliance must be provided.")

    processed: List[Dict[str, Any]] = []
    total_wh = Decimal("0.00")

    for idx, item in enumerate(appliances):
        name = str(item.get("name", "")).strip() or f"Appliance {idx + 1}"
        power_w = to_decimal(item.get("power_w", 0))
        qty = int(item.get("quantity", 1))
        usage_hours = to_decimal(item.get("usage_hours", 0))

        item_energy_wh = calculate_appliance_energy(power_w, qty, usage_hours)
        item_energy_kwh = quantize_2(item_energy_wh / Decimal("1000"))

        processed.append({
            "name": name,
            "power_w": quantize_2(power_w),
            "quantity": qty,
            "usage_hours": quantize_2(usage_hours),
            "energy_wh": item_energy_wh,
            "energy_kwh": item_energy_kwh,
        })
        total_wh += item_energy_wh

    total_wh_quant = quantize_2(total_wh)
    total_kwh_quant = quantize_2(total_wh / Decimal("1000"))

    return {
        "appliances": processed,
        "total_energy_wh": total_wh_quant,
        "total_energy_kwh": total_kwh_quant,
        "unit": "Wh/day",
    }


def calculate_solar_panel_capacity(
    total_energy_wh: Decimal,
    psh: Decimal,
) -> Dict[str, Any]:
    """
    Calculate required solar panel array capacity.

    Formula:
        P (Watts) = E (Wh/day) / (PSH (hours/day) × 0.76)

    Parameters:
        total_energy_wh: Total daily load in Wh/day (E)
        psh: Peak Sun Hours in hours/day (PSH)

    Validation:
        total_energy_wh > 0
        psh > 0
    """
    e_dec = to_decimal(total_energy_wh)
    psh_dec = to_decimal(psh)

    if e_dec <= Decimal("0"):
        raise ValueError("Total daily energy must be greater than 0 Wh/day.")
    if psh_dec <= Decimal("0"):
        raise ValueError("Peak Sun Hours (PSH) must be greater than 0.")

    denominator = psh_dec * SOLAR_PERFORMANCE_COEFFICIENT
    power_w = e_dec / denominator
    power_w_quant = quantize_2(power_w)
    power_kw_quant = quantize_2(power_w / Decimal("1000"))

    breakdown_text = (
        f"P = {e_dec:.2f} Wh/day / ({psh_dec:.2f} h/day × {SOLAR_PERFORMANCE_COEFFICIENT}) "
        f"= {power_w_quant} W ({power_kw_quant} kW)"
    )

    return {
        "formula": "P = E / (PSH × 0.76)",
        "coefficient": float(SOLAR_PERFORMANCE_COEFFICIENT),
        "psh": quantize_2(psh_dec),
        "required_panel_power_w": power_w_quant,
        "required_panel_power_kw": power_kw_quant,
        "breakdown": breakdown_text,
    }


def calculate_battery_capacity(
    total_energy_wh: Decimal,
    autonomy_days: Decimal,
    battery_type: str,
) -> Dict[str, Any]:
    """
    Calculate required battery bank capacity.

    Formula:
        B (Ah) = (1.25 × E (Wh/day) × D (days)) / V (Volts)

    Where:
        V is 48 V for lithium, 12 V for lead_acid.

    Parameters:
        total_energy_wh: Daily energy consumption in Wh/day (E)
        autonomy_days: Days of autonomy (D)
        battery_type: "lithium" or "lead_acid"
    """
    e_dec = to_decimal(total_energy_wh)
    d_dec = to_decimal(autonomy_days)
    b_type = str(battery_type).lower().strip()

    if e_dec <= Decimal("0"):
        raise ValueError("Total daily energy must be greater than 0 Wh/day.")
    if d_dec <= Decimal("0"):
        raise ValueError("Autonomy duration must be greater than 0 days.")
    if b_type not in BATTERY_NOMINAL_VOLTAGES:
        valid_types = ", ".join(BATTERY_NOMINAL_VOLTAGES.keys())
        raise ValueError(f"Unsupported battery type '{battery_type}'. Supported: {valid_types}.")

    nominal_voltage = BATTERY_NOMINAL_VOLTAGES[b_type]

    numerator = BATTERY_SAFETY_COEFFICIENT * e_dec * d_dec
    capacity_ah = numerator / nominal_voltage
    capacity_ah_quant = quantize_2(capacity_ah)

    nominal_energy_wh = quantize_2(numerator)
    nominal_energy_kwh = quantize_2(numerator / Decimal("1000"))

    breakdown_text = (
        f"B = ({BATTERY_SAFETY_COEFFICIENT} × {e_dec:.2f} Wh/day × {d_dec:.2f} days) / {nominal_voltage} V "
        f"= {capacity_ah_quant} Ah ({nominal_energy_kwh} kWh)"
    )

    return {
        "formula": "B(Ah) = (1.25 × E × D) / V",
        "coefficient": float(BATTERY_SAFETY_COEFFICIENT),
        "battery_type": b_type,
        "nominal_voltage_v": int(nominal_voltage),
        "autonomy_days": quantize_2(d_dec),
        "battery_capacity_ah": capacity_ah_quant,
        "battery_energy_wh": nominal_energy_wh,
        "battery_energy_kwh": nominal_energy_kwh,
        "breakdown": breakdown_text,
    }


def calculate_solar_system(
    appliances: List[Dict[str, Any]],
    psh: Decimal,
    autonomy_days: Decimal,
    battery_type: str,
) -> Dict[str, Any]:
    """
    Master calculation function aggregating load entry, solar sizing and battery storage.
    """
    energy_results = calculate_total_daily_energy(appliances)
    solar_results = calculate_solar_panel_capacity(
        energy_results["total_energy_wh"],
        psh,
    )
    battery_results = calculate_battery_capacity(
        energy_results["total_energy_wh"],
        autonomy_days,
        battery_type,
    )

    assumptions = [
        "Appliance energy is interpreted as daily consumption in Wh/day based on usage hours.",
        "Autonomy duration D is interpreted in full or partial days.",
        "Solar array sizing uses owner formula P = E / (PSH × 0.76) with P in Watts.",
        "Nominal system voltage is strictly 48 V for Lithium and 12 V for Lead-acid.",
        "Engineering calculations are based on provisional owner rules pending final sign-off.",
    ]

    return {
        "energy": energy_results,
        "solar": solar_results,
        "battery": battery_results,
        "assumptions": assumptions,
    }
