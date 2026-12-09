# Phase 20.2 — Classification Implementation

## 1. Authoritative Backend Module
File: `AbrEnergy/apps/calculator/psh_zones.py`
- `OFFICIAL_PSH_ZONES` / `OFFICIAL_PSH_ZONES_BY_CODE`: immutable canonical definitions.
- `validate_psh_value(psh) -> Decimal`: rejects `None`, booleans, empty strings, non-numeric values, `NaN`/`Infinity`, `<= 0`, and `> 12.00`.
- `classify_psh_zone(psh) -> OfficialPSHZone`: Decimal-safe, gap-free, overlap-free threshold classifier.
- `ensure_official_solar_zones(overwrite_existing=True)`: idempotently syncs `SolarZone` records in DB.
- `sync_city_zones(apply=False, overwrite_conflicts=False)`: audits and safely assigns city zones without silently overwriting conflicts.

## 2. Consumers Updated
- `AbrEnergy/apps/calculator/management/commands/seed_calculator_foundation.py`
- `AbrEnergy/apps/calculator/city_import_service.py`
- `AbrEnergy/apps/calculator/api/v1/serializers/catalog.py` (`SolarZoneSerializer`, `CitySerializer`)
