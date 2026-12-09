# Phase 21 — Backend Test Report

## 1. Environment & Configuration
- **Framework:** Django `5.2.16`, DRF, PostgreSQL (`localhost:5432`)
- **Python:** `3.14.6`
- **Pytest Config:** `AbrEnergy/pytest.ini` (`DJANGO_SETTINGS_MODULE = config.settings.test`, `addopts = --reuse-db --nomigrations -v`)
- **Test Database:** `abrenv_test` (isolated from development database)

## 2. Django System & Migration Checks
- `python manage.py check` -> **PASS** (`System check identified no issues (0 silenced).`, exit code `0`)
- `python manage.py makemigrations --check --dry-run` -> **PASS** (`No changes detected`, exit code `0`)
- `python manage.py showmigrations --plan | Select-String "\[ \]"` -> **3 pending migrations on dev DB** (not applied per Phase 21 safety rules):
  - `calculator.0011_phase19_analytics_indexes`
  - `calculator.0012_phase19_7_catalog_multilingual_names`
  - `users.0003_user_token_version`
- Isolated migration verification on fresh `abrenv_e2e_phase21` DB: `python manage.py migrate --noinput` applied all migrations cleanly with exit code `0`.

## 3. Pytest Suite Execution
- **Initial run (before Phase 21 fix):** `652 passed, 1 warning in 40.55s` (exit code `0`) — exact match with Batch 03 baseline (`652 passed`).
- **Final run (after `card_image.py` mixed-script fix + regression test):**
  - Command: `python -m pytest -q`
  - Result: **`653 passed, 1 warning in 32.83s`** (exit code `0`)
  - Only warning: `openpyxl` header/footer parse `UserWarning` during `test_official_excel_import_and_zone_classification`.
  - Raw log: [pytest-full.log](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-21/evidence/pytest-full.log)

## 4. Geography & Data Seeding Verification (Isolated `abrenv_e2e_phase21`)
- `seed_calculator_foundation`: Seeded 4 official solar zones, 9 appliances with variants, and 2 standard solar panels (620W default, 550W).
- `import_iran_cities --file "E:\Ilia Jamali\prog\abar\calculator\Iran-Cities - PSH.xlsx"` (Dry Run): Scanned 1123 rows, would create 1123, 0 rejected, DB count remained 0.
- `import_iran_cities --apply`: Created 1123 cities across 31 provinces, 0 rejected, 0 conflicts.
- `sync_iran_city_zones --apply`: Assigned 1123/1123 cities (`zone_1`: 164, `zone_2`: 183, `zone_3`: 511, `zone_4`: 265, `unassigned`: 0).

## 5. Verdict
**PASS** — All 653 backend tests, system checks, migration consistency checks, and isolated seeding/import workflows passed.
