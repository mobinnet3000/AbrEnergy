"""
Authoritative PSH Zone Definitions and Classification for AbarEnergy (Phase 20.2).

Official 4-zone classification thresholds (owner-approved):
- Zone 1 (پرتو / Ray):       PSH < 5.5         Color: #2EC4B6
- Zone 2 (شعله / Flare):     5.5 <= PSH < 6.0  Color: #3AB6FF
- Zone 3 (تابان / Taban):     6.0 <= PSH <= 6.5 Color: #FF006E
- Zone 4 (خورشیدی / Khorshidi): PSH > 6.5       Color: #FB5607

Note on separation of concerns:
1. Zone classification thresholds determine which zone a PSH value belongs to.
2. Representative/display PSH values (`psh_value` on SolarZone) are strictly for
   display/reference in admin/UI and are NEVER used to override individual city PSH.
3. Individual cities store their own verified PSH (`City.psh`) used by the PV sizing
   formula P = E / (PSH * 0.76).
"""

from dataclasses import dataclass
from decimal import Decimal, InvalidOperation
from typing import Any, Dict, List, Optional, Tuple

MAX_VALID_PSH = Decimal("12.00")
THRESHOLD_FLARE_MIN = Decimal("5.5")
THRESHOLD_TABAN_MIN = Decimal("6.0")
THRESHOLD_TABAN_MAX = Decimal("6.5")


@dataclass(frozen=True)
class OfficialPSHZone:
    code: str
    zone_number: int
    name_fa: str
    name_en: str
    name_ar: str
    display_name: str
    color: str
    representative_psh: Decimal
    min_psh: Optional[Decimal]
    max_psh: Optional[Decimal]
    classification_rule: str
    description_fa: str
    display_order: int

    def localized_name(self, lang: str = "fa") -> str:
        if lang == "en":
            return self.name_en
        if lang == "ar":
            return self.name_ar
        return self.name_fa


OFFICIAL_PSH_ZONES: Tuple[OfficialPSHZone, ...] = (
    OfficialPSHZone(
        code="zone_1",
        zone_number=1,
        name_fa="پرتو",
        name_en="Ray",
        name_ar="Ray",
        display_name="زون ۱ - پرتو",
        color="#2EC4B6",
        representative_psh=Decimal("5.00"),
        min_psh=Decimal("0.00"),
        max_psh=Decimal("5.49"),
        classification_rule="PSH < 5.5",
        description_fa="مناطق با ساعات اوج تابش کمتر از ۵.۵ ساعت در روز (PSH < 5.5).",
        display_order=1,
    ),
    OfficialPSHZone(
        code="zone_2",
        zone_number=2,
        name_fa="شعله",
        name_en="Flare",
        name_ar="Flare",
        display_name="زون ۲ - شعله",
        color="#3AB6FF",
        representative_psh=Decimal("5.75"),
        min_psh=Decimal("5.50"),
        max_psh=Decimal("5.99"),
        classification_rule="5.5 <= PSH < 6.0",
        description_fa="مناطق با ساعات اوج تابش ۵.۵ تا کمتر از ۶.۰ ساعت در روز (5.5 <= PSH < 6.0).",
        display_order=2,
    ),
    OfficialPSHZone(
        code="zone_3",
        zone_number=3,
        name_fa="تابان",
        name_en="Taban",
        name_ar="Taban",
        display_name="زون ۳ - تابان",
        color="#FF006E",
        representative_psh=Decimal("6.25"),
        min_psh=Decimal("6.00"),
        max_psh=Decimal("6.50"),
        classification_rule="6.0 <= PSH <= 6.5",
        description_fa="مناطق با ساعات اوج تابش ۶.۰ تا ۶.۵ ساعت در روز (6.0 <= PSH <= 6.5).",
        display_order=3,
    ),
    OfficialPSHZone(
        code="zone_4",
        zone_number=4,
        name_fa="خورشیدی",
        name_en="Khorshidi",
        name_ar="Khorshidi",
        display_name="زون ۴ - خورشیدی",
        color="#FB5607",
        representative_psh=Decimal("6.75"),
        min_psh=Decimal("6.51"),
        max_psh=None,
        classification_rule="PSH > 6.5",
        description_fa="مناطق با ساعات اوج تابش بیش از ۶.۵ ساعت در روز (PSH > 6.5).",
        display_order=4,
    ),
)

OFFICIAL_PSH_ZONES_BY_CODE: Dict[str, OfficialPSHZone] = {
    z.code: z for z in OFFICIAL_PSH_ZONES
}


def validate_psh_value(psh: Any) -> Decimal:
    """
    Validate and convert a PSH value to Decimal.
    Rejects None, booleans, empty strings, NaN/Infinity, <= 0, and > 12.00.
    """
    if psh is None or isinstance(psh, bool):
        raise ValueError("PSH value is required and must be a positive number.")

    if isinstance(psh, Decimal):
        psh_dec = psh
    else:
        raw = str(psh).strip()
        if not raw:
            raise ValueError("PSH value cannot be empty.")
        try:
            psh_dec = Decimal(raw)
        except InvalidOperation as exc:
            raise ValueError(f"Invalid PSH numeric value: {psh!r}") from exc

    if not psh_dec.is_finite():
        raise ValueError(f"PSH value must be finite: {psh!r}")

    if psh_dec <= Decimal("0"):
        raise ValueError(f"PSH value must be greater than 0: {psh_dec}")

    if psh_dec > MAX_VALID_PSH:
        raise ValueError(f"PSH value cannot exceed {MAX_VALID_PSH}: {psh_dec}")

    return psh_dec


def classify_psh_zone(psh: Any) -> OfficialPSHZone:
    """
    Authoritative Decimal-safe PSH classification into the 4 official zones.
    - PSH < 5.5         -> Zone 1 (پرتو / Ray)
    - 5.5 <= PSH < 6.0  -> Zone 2 (شعله / Flare)
    - 6.0 <= PSH <= 6.5 -> Zone 3 (تابان / Taban)
    - PSH > 6.5         -> Zone 4 (خورشیدی / Khorshidi)
    """
    psh_dec = validate_psh_value(psh)

    if psh_dec < THRESHOLD_FLARE_MIN:
        return OFFICIAL_PSH_ZONES_BY_CODE["zone_1"]
    if psh_dec < THRESHOLD_TABAN_MIN:
        return OFFICIAL_PSH_ZONES_BY_CODE["zone_2"]
    if psh_dec <= THRESHOLD_TABAN_MAX:
        return OFFICIAL_PSH_ZONES_BY_CODE["zone_3"]
    return OFFICIAL_PSH_ZONES_BY_CODE["zone_4"]


def ensure_official_solar_zones(overwrite_existing: bool = True) -> Dict[str, Any]:
    """
    Idempotently ensure the 4 official SolarZone records exist in the database.
    Returns mapping of zone code -> SolarZone instance.
    """
    from apps.calculator.models import SolarZone

    result: Dict[str, Any] = {}
    for spec in OFFICIAL_PSH_ZONES:
        defaults = {
            "name": spec.name_fa,
            "display_name": spec.display_name,
            "psh_value": spec.representative_psh,
            "color": spec.color,
            "min_psh": spec.min_psh,
            "max_psh": spec.max_psh,
            "description": spec.description_fa,
            "source_info": "Owner-Approved Official PSH Zones (Phase 20.2)",
            "is_active": True,
            "display_order": spec.display_order,
        }
        if overwrite_existing:
            zone_obj, _ = SolarZone.objects.update_or_create(code=spec.code, defaults=defaults)
        else:
            zone_obj, _ = SolarZone.objects.get_or_create(code=spec.code, defaults=defaults)
        result[spec.code] = zone_obj
    return result


def resolve_solar_zone_for_psh(
    psh: Any,
    zones_by_code: Optional[Dict[str, Any]] = None,
):
    """
    Classify PSH and return the corresponding SolarZone DB object (or None if not seeded).
    """
    from apps.calculator.models import SolarZone

    spec = classify_psh_zone(psh)
    if zones_by_code is not None:
        return zones_by_code.get(spec.code)
    return SolarZone.objects.filter(code=spec.code, is_active=True).first()


def sync_city_zones(
    apply: bool = False,
    overwrite_conflicts: bool = False,
) -> Dict[str, Any]:
    """
    Audit and optionally assign official PSH zones to City records in the database.

    - Never fabricates PSH values.
    - Cities with invalid/missing PSH are reported as `unresolved_invalid_psh`.
    - Cities with `zone=None` are assigned when `apply=True`.
    - Cities whose existing `zone.code` differs from `classify_psh_zone(city.psh).code`
      are reported in `conflicts` and only updated if `apply=True and overwrite_conflicts=True`.
    """
    from django.db import transaction
    from apps.calculator.models import City, Province, SolarZone

    report: Dict[str, Any] = {
        "apply": apply,
        "overwrite_conflicts": overwrite_conflicts,
        "total_provinces": Province.objects.count(),
        "total_cities": 0,
        "already_consistent": 0,
        "unassigned_count": 0,
        "assigned_count": 0,
        "conflicts_count": 0,
        "conflicts_resolved_count": 0,
        "unresolved_invalid_psh_count": 0,
        "zone_distribution": {spec.code: 0 for spec in OFFICIAL_PSH_ZONES},
        "conflicts": [],
        "unresolved_invalid_psh": [],
    }
    report["zone_distribution"]["unassigned"] = 0

    def _run() -> None:
        if apply:
            zones_by_code = ensure_official_solar_zones(overwrite_existing=True)
        else:
            zones_by_code = {
                z.code: z
                for z in SolarZone.objects.filter(code__in=OFFICIAL_PSH_ZONES_BY_CODE.keys())
            }

        cities = list(City.objects.select_related("province", "zone").order_by("province__name", "name", "id"))
        report["total_cities"] = len(cities)

        to_update: List[City] = []
        for city in cities:
            try:
                expected_spec = classify_psh_zone(city.psh)
            except ValueError as err:
                report["unresolved_invalid_psh_count"] += 1
                report["unresolved_invalid_psh"].append({
                    "city_id": str(city.id),
                    "city_name": city.name,
                    "province": city.province.name if city.province_id else "",
                    "psh": str(city.psh),
                    "reason": str(err),
                })
                if city.zone_id is None:
                    report["zone_distribution"]["unassigned"] += 1
                continue

            expected_zone = zones_by_code.get(expected_spec.code)

            if city.zone_id is None:
                report["unassigned_count"] += 1
                if apply and expected_zone is not None:
                    city.zone = expected_zone
                    to_update.append(city)
                    report["assigned_count"] += 1
                    report["zone_distribution"][expected_spec.code] += 1
                else:
                    report["zone_distribution"]["unassigned"] += 1
            elif city.zone.code == expected_spec.code:
                report["already_consistent"] += 1
                report["zone_distribution"][expected_spec.code] += 1
            else:
                report["conflicts_count"] += 1
                report["conflicts"].append({
                    "city_id": str(city.id),
                    "city_name": city.name,
                    "province": city.province.name if city.province_id else "",
                    "psh": str(city.psh),
                    "existing_zone_code": city.zone.code,
                    "expected_zone_code": expected_spec.code,
                })
                if apply and overwrite_conflicts and expected_zone is not None:
                    city.zone = expected_zone
                    to_update.append(city)
                    report["conflicts_resolved_count"] += 1
                    report["zone_distribution"][expected_spec.code] += 1
                else:
                    existing_code = city.zone.code
                    report["zone_distribution"][existing_code] = report["zone_distribution"].get(existing_code, 0) + 1

        if apply and to_update:
            City.objects.bulk_update(to_update, ["zone"])

    if apply:
        with transaction.atomic():
            _run()
    else:
        _run()

    return report
