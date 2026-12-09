"""
Scientific Environmental Impact & 15-Year-Old Zagros Oak (Quercus brantii Lindl.)
Carbon Sequestration Service (Phase 18.3).

Strictly enforces scientific provenance:
- Never displays fabricated or unverified CO2 or tree-equivalent numbers.
- Only factors with status='VERIFIED' and is_verified=True enter production calculations.
- Separates cumulative carbon stock from annual CO2 sequestration:
  Annual CO2 Sequestration = Annual Biomass Increment * Carbon Fraction * (44 / 12).
"""

from decimal import Decimal, ROUND_HALF_UP
from typing import Any, Dict, Optional

from apps.calculator.models import EnvironmentalFactor

CO2_TO_CARBON_RATIO = Decimal("44") / Decimal("12")

DEFAULT_SCIENTIFIC_REASON = (
    "Age-15 specific annual CO2 uptake for Quercus brantii Lindl. in Zagros forests "
    "is not yet scientifically verified in peer-reviewed literature; adult-tree growth "
    "rates cannot be extrapolated to 15-year-old trees without a validated age-specific model."
)


def _quantize_2(val: Decimal) -> float:
    return float(val.quantize(Decimal("0.01"), rounding=ROUND_HALF_UP))


def get_environmental_metrics(daily_consumption_kwh: Optional[Decimal] = None) -> Dict[str, Any]:
    """
    Compute environmental metrics from the active VERIFIED EnvironmentalFactor.
    If no verified factor exists, returns available=False with transparent scientific metadata.
    """
    verified = (
        EnvironmentalFactor.objects.filter(
            is_active=True,
            is_verified=True,
            status="VERIFIED",
        )
        .order_by("-valid_from", "-created_at")
        .first()
    )

    if not verified:
        latest = (
            EnvironmentalFactor.objects.filter(is_active=True)
            .order_by("-valid_from", "-created_at")
            .first()
        )
        return {
            "available": False,
            "status": latest.status if latest else "UNAVAILABLE",
            "is_verified": False,
            "reference_tree_species": latest.reference_tree_species if latest else "Quercus brantii Lindl.",
            "reference_tree_age_years": latest.reference_tree_age_years if latest else 15,
            "annual_co2_avoided_kg": None,
            "tree_equivalent_annual": None,
            "co2_emission_factor_kg_per_kwh": None,
            "annual_co2_absorption_kg": None,
            "source_title": latest.source_title if latest else "Askari et al. (2017); Mahdavi et al. (2020); Arsalani et al. (2025)",
            "doi": latest.doi if latest else "10.17221/122/2015-JFS",
            "methodology": latest.methodology if latest else "",
            "geographical_scope": latest.geographical_scope if latest else "Zagros Mountains, Iran",
            "valid_from": latest.valid_from.isoformat() if latest and latest.valid_from else None,
            "version": latest.version if latest else "v1.0-audit",
            "uncertainty": latest.uncertainty if latest else {},
            "reason": DEFAULT_SCIENTIFIC_REASON,
        }

    # Resolve annual CO2 absorption per 15-year-old reference oak
    tree_co2_kg = verified.annual_co2_absorption_kg
    if tree_co2_kg is None and verified.annual_biomass_increment_kg and verified.carbon_fraction:
        tree_co2_kg = (
            verified.annual_biomass_increment_kg
            * verified.carbon_fraction
            * CO2_TO_CARBON_RATIO
        )

    grid_factor = verified.co2_emission_factor_kg_per_kwh
    if not tree_co2_kg or tree_co2_kg <= 0 or not grid_factor or grid_factor <= 0:
        return {
            "available": False,
            "status": "UNAVAILABLE",
            "is_verified": False,
            "reference_tree_species": verified.reference_tree_species,
            "reference_tree_age_years": verified.reference_tree_age_years,
            "annual_co2_avoided_kg": None,
            "tree_equivalent_annual": None,
            "co2_emission_factor_kg_per_kwh": None,
            "annual_co2_absorption_kg": None,
            "source_title": verified.source_title,
            "doi": verified.doi,
            "methodology": verified.methodology,
            "geographical_scope": verified.geographical_scope,
            "valid_from": verified.valid_from.isoformat() if verified.valid_from else None,
            "version": verified.version,
            "uncertainty": verified.uncertainty or {},
            "reason": "Verified factor is missing positive CO2 emission or tree absorption parameters.",
        }

    annual_co2_avoided_kg = None
    tree_equivalent_annual = None
    if daily_consumption_kwh is not None and Decimal(str(daily_consumption_kwh)) > 0:
        # Off-grid avoided CO2 is based on usable daily load electricity displaced (kWh/day * 365),
        # not raw nominal panel capacity.
        annual_usable_kwh = Decimal(str(daily_consumption_kwh)) * Decimal("365")
        avoided_dec = annual_usable_kwh * grid_factor
        tree_eq_dec = avoided_dec / tree_co2_kg
        annual_co2_avoided_kg = _quantize_2(avoided_dec)
        tree_equivalent_annual = _quantize_2(tree_eq_dec)

    return {
        "available": True,
        "status": "VERIFIED",
        "is_verified": True,
        "reference_tree_species": verified.reference_tree_species,
        "reference_tree_age_years": verified.reference_tree_age_years,
        "annual_co2_avoided_kg": annual_co2_avoided_kg,
        "tree_equivalent_annual": tree_equivalent_annual,
        "co2_emission_factor_kg_per_kwh": float(grid_factor),
        "annual_co2_absorption_kg": _quantize_2(tree_co2_kg),
        "source_title": verified.source_title,
        "doi": verified.doi,
        "methodology": verified.methodology,
        "geographical_scope": verified.geographical_scope,
        "valid_from": verified.valid_from.isoformat() if verified.valid_from else None,
        "version": verified.version,
        "uncertainty": verified.uncertainty or {},
        "reason": None,
    }


# Phase 22 — Documented Single-Source-of-Truth Environmental Impact Configuration
DOCUMENTED_GRID_FACTOR_CONFIG = {
    "region": "Iran",
    "value_kg_co2e_per_kwh": Decimal("0.65953"),
    "unit": "kg CO2e/kWh",
    "reference_year": 2025,
    "source": "Ember Yearly Electricity Data (2026), republished by Our World in Data",
    "source_url": "https://sustainabilityreference.com/emission-factors/factor/owid-ember-electricity-grid-average-ir-2025",
    "last_reviewed": "2026-12-03",
    "methodology": (
        "Average lifecycle electricity grid emission intensity for Iran (2025), "
        "not a marginal emission factor. Annual displaced electricity = Daily load energy (kWh/day) * 365."
    ),
    "is_active": True,
}

DOCUMENTED_TREE_FACTOR_CONFIG = {
    "value_metric_tons_per_tree_year": Decimal("0.060"),
    "value_kg_per_tree_year": Decimal("60.0"),
    "unit": "metric ton CO2 / urban tree / year",
    "source": "US EPA — Greenhouse Gas Equivalencies Calculator, Calculations and References",
    "source_url": "https://www.epa.gov/energy/greenhouse-gas-equivalencies-calculator-calculations-and-references",
    "last_reviewed": "2026-12-03",
    "methodology": (
        "Approximate visual indicator based on US EPA urban tree carbon sequestration average "
        "(0.060 metric ton CO2 / urban tree / year); not specific to Iranian tree species or climate."
    ),
    "is_active": True,
}


def get_documented_environmental_impact(
    daily_consumption_kwh: Optional[Decimal | float | int | str] = None,
) -> Dict[str, Any]:
    """
    Compute transparent, documented environmental impact estimates (Phase 22)
    from valid daily load consumption (kWh/day) using the single-source-of-truth
    Ember/OWID 2025 Iran grid factor and US EPA urban tree equivalency.
    """
    if (
        not DOCUMENTED_GRID_FACTOR_CONFIG["is_active"]
        or not DOCUMENTED_TREE_FACTOR_CONFIG["is_active"]
        or daily_consumption_kwh is None
    ):
        return {"available": False}

    try:
        daily_kwh = Decimal(str(daily_consumption_kwh))
    except Exception:
        return {"available": False}

    if daily_kwh <= Decimal("0"):
        return {"available": False}

    grid_factor = DOCUMENTED_GRID_FACTOR_CONFIG["value_kg_co2e_per_kwh"]
    tree_kg = DOCUMENTED_TREE_FACTOR_CONFIG["value_kg_per_tree_year"]

    annual_displaced_kwh = (daily_kwh * Decimal("365")).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)
    annual_co2_avoided_kg = (annual_displaced_kwh * grid_factor).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)
    annual_co2_avoided_tonnes = (annual_co2_avoided_kg / Decimal("1000")).quantize(
        Decimal("0.001"), rounding=ROUND_HALF_UP
    )
    urban_tree_equivalent = (annual_co2_avoided_kg / tree_kg).quantize(Decimal("0.1"), rounding=ROUND_HALF_UP)

    return {
        "available": True,
        "daily_energy_kwh": float(daily_kwh.quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)),
        "annual_displaced_kwh": float(annual_displaced_kwh),
        "annual_co2_avoided_kg": float(annual_co2_avoided_kg),
        "annual_co2_avoided_tonnes": float(annual_co2_avoided_tonnes),
        "urban_tree_equivalent_annual": float(urban_tree_equivalent),
        "grid_factor": {
            "region": DOCUMENTED_GRID_FACTOR_CONFIG["region"],
            "value": float(grid_factor),
            "unit": DOCUMENTED_GRID_FACTOR_CONFIG["unit"],
            "reference_year": DOCUMENTED_GRID_FACTOR_CONFIG["reference_year"],
            "source": DOCUMENTED_GRID_FACTOR_CONFIG["source"],
            "source_url": DOCUMENTED_GRID_FACTOR_CONFIG["source_url"],
            "last_reviewed": DOCUMENTED_GRID_FACTOR_CONFIG["last_reviewed"],
            "methodology": DOCUMENTED_GRID_FACTOR_CONFIG["methodology"],
        },
        "tree_factor": {
            "value_metric_tons": float(DOCUMENTED_TREE_FACTOR_CONFIG["value_metric_tons_per_tree_year"]),
            "unit": DOCUMENTED_TREE_FACTOR_CONFIG["unit"],
            "source": DOCUMENTED_TREE_FACTOR_CONFIG["source"],
            "source_url": DOCUMENTED_TREE_FACTOR_CONFIG["source_url"],
            "last_reviewed": DOCUMENTED_TREE_FACTOR_CONFIG["last_reviewed"],
            "methodology": DOCUMENTED_TREE_FACTOR_CONFIG["methodology"],
        },
    }
