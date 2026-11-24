import os
import re
from decimal import Decimal, InvalidOperation
from django.db import transaction
import openpyxl
from apps.calculator.models import Province, City, SolarZone


DEFAULT_EXCEL_PATH = r"E:\Ilia Jamali\prog\abar\calculator\Iran-Cities - PSH.xlsx"


def normalize_persian_text(val: str) -> str:
    """Normalize Arabic characters to Persian standard."""
    if not val:
        return ""
    s = str(val).strip()
    s = s.replace("ي", "ی").replace("ك", "ک")
    s = re.sub(r"\s+", " ", s)
    return s


def import_iran_cities(excel_path: str = None, auto_assign_preliminary_zones: bool = False):
    """
    Transactional, idempotent import of verified Iranian cities from the official Excel dataset.
    Re-running this import updates existing records without creating duplicates.
    """
    path = excel_path or DEFAULT_EXCEL_PATH
    if not os.path.exists(path):
        raise FileNotFoundError(f"Source file not found at: {path}")

    wb = openpyxl.load_workbook(path, data_only=True)
    if "DB" not in wb.sheetnames:
        raise ValueError(f"Sheet 'DB' not found in {path}. Available sheets: {wb.sheetnames}")

    sheet = wb["DB"]
    header = [sheet.cell(1, c).value for c in range(1, sheet.max_column + 1)]
    # Expected: ['State', 'City', 'latitude(φ)', 'longitude(λ)', '^PSH', '^TEMP', 'Optimum tilt']

    stats = {
        "source_file": path,
        "total_rows_scanned": 0,
        "provinces_created": 0,
        "provinces_existing": 0,
        "cities_created": 0,
        "cities_updated": 0,
        "rejected_rows": [],
    }

    # If preliminary zones exist or are requested, pre-fetch them
    zones = list(SolarZone.objects.filter(is_active=True)) if auto_assign_preliminary_zones else []

    with transaction.atomic():
        # Iterate over rows starting at row 2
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

            # Validate PSH
            try:
                psh_dec = Decimal(str(raw_psh).strip())
                if psh_dec <= Decimal("0") or psh_dec > Decimal("12"):
                    raise ValueError(f"PSH out of valid range: {psh_dec}")
            except (InvalidOperation, ValueError, TypeError) as err:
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
                    temp_dec = Decimal(str(raw_temp).strip())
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

            # Get or create Province
            prov, created_prov = Province.objects.get_or_create(
                name=norm_state,
                defaults={"slug": norm_state.replace(" ", "-"), "is_active": True},
            )
            if created_prov:
                stats["provinces_created"] += 1
            else:
                stats["provinces_existing"] += 1

            # Match zone if requested and matches zone criteria
            assigned_zone = None
            if auto_assign_preliminary_zones and zones:
                for z in zones:
                    if z.min_psh is not None and z.max_psh is not None:
                        if z.min_psh <= psh_dec <= z.max_psh:
                            assigned_zone = z
                            break

            city_obj, created_city = City.objects.update_or_create(
                province=prov,
                name=norm_city,
                defaults={
                    "slug": f"{prov.name}-{norm_city}".replace(" ", "-"),
                    "latitude": str(raw_lat or "").strip(),
                    "longitude": str(raw_lon or "").strip(),
                    "psh": psh_dec,
                    "average_temperature": temp_dec,
                    "optimum_tilt": tilt_int,
                    "source_info": f"Iran-Cities - PSH.xlsx (Row {row_idx})",
                    "is_active": True,
                    **({"zone": assigned_zone} if (assigned_zone and auto_assign_preliminary_zones) else {}),
                },
            )

            if created_city:
                stats["cities_created"] += 1
            else:
                stats["cities_updated"] += 1

    stats["rejected_count"] = len(stats["rejected_rows"])
    stats["total_provinces"] = Province.objects.count()
    stats["total_cities"] = City.objects.count()
    return stats
