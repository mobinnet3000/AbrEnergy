import os
import re
from decimal import Decimal, InvalidOperation
from django.db import transaction
import openpyxl
from apps.calculator.models import Province, City
from apps.calculator.psh_zones import (
    classify_psh_zone,
    ensure_official_solar_zones,
    validate_psh_value,
)


DEFAULT_EXCEL_PATH = r"E:\Ilia Jamali\prog\abar\calculator\Iran-Cities - PSH.xlsx"


def normalize_persian_text(val: str) -> str:
    """Normalize Arabic characters to Persian standard."""
    if not val:
        return ""
    s = str(val).strip()
    s = s.replace("ي", "ی").replace("ك", "ک")
    s = re.sub(r"\s+", " ", s)
    return s


def _quantize_2dp(val: Decimal | None) -> Decimal | None:
    if val is None:
        return None
    return val.quantize(Decimal("0.01"))


def _city_needs_update(existing_city: City, defaults: dict) -> bool:
    for field, new_val in defaults.items():
        if field == "zone":
            if new_val is not None and existing_city.zone_id != new_val.id:
                return True
        else:
            if getattr(existing_city, field) != new_val:
                return True
    return False


def import_iran_cities(
    excel_path: str = None,
    auto_assign_preliminary_zones: bool = False,
    dry_run: bool = False,
):
    """
    Transactional, idempotent import of verified Iranian cities from the official Excel dataset.
    Supports dry_run=True (no database writes) and dry_run=False (atomic write).
    Re-running this import skips unchanged records and updates changed records without creating duplicates.
    """
    path = excel_path or DEFAULT_EXCEL_PATH
    if not os.path.exists(path):
        raise FileNotFoundError(f"Source file not found at: {path}")

    wb = openpyxl.load_workbook(path, data_only=True)
    if "DB" not in wb.sheetnames:
        raise ValueError(f"Sheet 'DB' not found in {path}. Available sheets: {wb.sheetnames}")

    sheet = wb["DB"]

    stats = {
        "source_file": path,
        "dry_run": dry_run,
        "applied": not dry_run,
        "total_rows_scanned": 0,
        "provinces_created": 0,
        "provinces_existing": 0,
        "cities_created": 0,
        "cities_updated": 0,
        "cities_unchanged": 0,
        "zones_assigned": 0,
        "zone_conflicts": [],
        "duplicate_rows": [],
        "rejected_rows": [],
    }

    def _process_rows():
        from apps.calculator.models import SolarZone

        if auto_assign_preliminary_zones:
            if dry_run:
                zones_by_code = {z.code: z for z in SolarZone.objects.all()}
            else:
                zones_by_code = ensure_official_solar_zones(overwrite_existing=True)
        else:
            zones_by_code = {}

        seen_provinces = set(Province.objects.values_list("name", flat=True))
        seen_city_keys = set()

        for row_idx in range(2, sheet.max_row + 1):
            raw_state = sheet.cell(row_idx, 1).value
            raw_city = sheet.cell(row_idx, 2).value
            raw_lat = sheet.cell(row_idx, 3).value
            raw_lon = sheet.cell(row_idx, 4).value
            raw_psh = sheet.cell(row_idx, 5).value
            raw_temp = sheet.cell(row_idx, 6).value
            raw_tilt = sheet.cell(row_idx, 7).value

            # Skip trailing completely blank rows
            if not raw_state and not raw_city and raw_psh is None:
                continue

            stats["total_rows_scanned"] += 1

            if not raw_state or not raw_city:
                stats["rejected_rows"].append({
                    "row": row_idx,
                    "reason": "Missing state or city name",
                    "data": {"state": raw_state, "city": raw_city},
                })
                continue

            # Validate PSH using authoritative PSH validator
            try:
                psh_raw_dec = validate_psh_value(raw_psh)
                psh_dec = _quantize_2dp(psh_raw_dec)
            except ValueError as err:
                stats["rejected_rows"].append({
                    "row": row_idx,
                    "reason": f"Invalid PSH value '{raw_psh}': {err}",
                    "data": {"state": raw_state, "city": raw_city, "psh": raw_psh},
                })
                continue

            # Validate temperature & tilt
            temp_dec = None
            if raw_temp is not None:
                try:
                    temp_dec = _quantize_2dp(Decimal(str(raw_temp).strip()))
                except (InvalidOperation, ValueError, TypeError):
                    pass

            tilt_int = None
            if raw_tilt is not None:
                try:
                    tilt_int = int(round(float(raw_tilt)))
                except (ValueError, TypeError):
                    pass

            norm_state = normalize_persian_text(raw_state)
            norm_city = normalize_persian_text(raw_city)
            city_key = (norm_state, norm_city)
            if city_key in seen_city_keys:
                stats["duplicate_rows"].append({
                    "row": row_idx,
                    "province": norm_state,
                    "city": norm_city,
                    "reason": "Duplicate (province, city) in source file",
                })
                continue
            seen_city_keys.add(city_key)

            if dry_run:
                prov = Province.objects.filter(name=norm_state).first()
                if norm_state in seen_provinces:
                    stats["provinces_existing"] += 1
                else:
                    seen_provinces.add(norm_state)
                    stats["provinces_created"] += 1
            else:
                prov, created_prov = Province.objects.get_or_create(
                    name=norm_state,
                    defaults={"slug": norm_state.replace(" ", "-"), "is_active": True},
                )
                if created_prov:
                    stats["provinces_created"] += 1
                else:
                    stats["provinces_existing"] += 1

            # Classify using authoritative Phase 20.2 thresholds
            expected_spec = classify_psh_zone(psh_raw_dec) if auto_assign_preliminary_zones else None
            assigned_zone = zones_by_code.get(expected_spec.code) if expected_spec else None

            existing_city = (
                City.objects.select_related("zone").filter(province=prov, name=norm_city).first()
                if prov is not None
                else None
            )

            zone_to_set = None
            would_assign_zone = False
            if auto_assign_preliminary_zones and expected_spec is not None:
                if existing_city is None or existing_city.zone_id is None:
                    zone_to_set = assigned_zone
                    would_assign_zone = True
                elif existing_city.zone.code != expected_spec.code:
                    stats["zone_conflicts"].append({
                        "row": row_idx,
                        "province": norm_state,
                        "city": norm_city,
                        "psh": str(psh_dec),
                        "existing_zone_code": existing_city.zone.code,
                        "expected_zone_code": expected_spec.code,
                    })

            defaults = {
                "slug": f"{norm_state}-{norm_city}".replace(" ", "-"),
                "latitude": str(raw_lat or "").strip(),
                "longitude": str(raw_lon or "").strip(),
                "psh": psh_dec,
                "average_temperature": temp_dec,
                "optimum_tilt": tilt_int,
                "source_info": f"Iran-Cities - PSH.xlsx (Row {row_idx})",
                "is_active": True,
            }
            if zone_to_set is not None:
                defaults["zone"] = zone_to_set

            if would_assign_zone:
                stats["zones_assigned"] += 1

            if existing_city is None:
                if not dry_run:
                    City.objects.create(province=prov, name=norm_city, **defaults)
                stats["cities_created"] += 1
            elif _city_needs_update(existing_city, defaults):
                if not dry_run:
                    for field, val in defaults.items():
                        setattr(existing_city, field, val)
                    existing_city.save()
                stats["cities_updated"] += 1
            else:
                stats["cities_unchanged"] += 1

    if dry_run:
        _process_rows()
    else:
        with transaction.atomic():
            _process_rows()

    stats["rejected_count"] = len(stats["rejected_rows"])
    stats["duplicate_count"] = len(stats["duplicate_rows"])
    stats["conflict_count"] = len(stats["zone_conflicts"]) + stats["duplicate_count"]
    stats["total_provinces"] = Province.objects.count()
    stats["total_cities"] = City.objects.count()
    return stats
