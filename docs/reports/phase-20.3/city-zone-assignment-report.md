# Phase 20.3 — City-Zone Assignment Report

## 1. Classification Breakdown (1,123 Cities)
Using the authoritative Phase 20.2 `classify_psh_zone()`:

| Zone | Code | Persian | English | Rule | Cities Count |
|---|---|---|---|---|---|
| 1 | `zone_1` | پرتو | Ray | `PSH < 5.5` | **164** |
| 2 | `zone_2` | شعله | Flare | `5.5 <= PSH < 6.0` | **183** |
| 3 | `zone_3` | تابان | Taban | `6.0 <= PSH <= 6.5` | **511** |
| 4 | `zone_4` | خورشیدی | Khorshidi | `PSH > 6.5` | **265** |
| **Total** | | | | | **1,123** |

- Unresolved / Invalid PSH cities: **0**
- Conflicting assignments in source: **0**

## 2. Safe Assignment & Conflict Preservation
- `city_import_service.py` now uses `classify_psh_zone()` and `ensure_official_solar_zones()`.
- If an existing `City` in DB already has a different `zone`, `import_iran_cities()` and `sync_city_zones(apply=True, overwrite_conflicts=False)` record the conflict without silently overwriting it.
- Management command `python manage.py sync_iran_city_zones` supports `--dry-run` (default), `--apply`, `--fix-conflicts`, and `--json`.
