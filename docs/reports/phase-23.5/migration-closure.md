# Phase 23.5 — Django Migration Closure Audit

**Date:** 2026-12-08  
**Scope:** Complete Django migration graph audit, model/migration consistency, index/constraint review, data-loss risk assessment, and Production deployment plan. (No migrations were executed against Production.)

---

## 1. Automated Consistency & Local State Checks

| Check | Command | Exit Code | Output |
|---|---|---:|---|
| Django System Check | `python manage.py check` | **0** | `System check identified no issues (0 silenced).` |
| Model/Migration Sync | `python manage.py makemigrations --check --dry-run` | **0** | `No changes detected` |
| Local Dev Applied State | `python manage.py showmigrations --list` | **0** | `0` unapplied (`[ ]`) migrations across all apps |

---

## 2. Complete Migration Graph Inventory

- `articles`: `0001_initial` → `0005_categorytranslation`
- `calculator`: `0001_initial` → `0012_phase19_7_catalog_multilingual_names` (no migrations after `0012`)
- `contacts`: `0001_initial` → `0002_initial`
- `core`: `0001_initial` → `0003_sitesettings_address_ar_...`
- `gallery`: `0001_initial` → `0005_gallerycategorytranslation`
- `homepage`: `0001_initial`
- `media_manager`: `0001_initial` → `0004_alter_mediafile_...`
- `notifications`: `0001_initial` → `0002_initial`
- `products`: `0001_initial` → `0003_productspecification_language_and_more`
- `projects`: `0001_initial` → `0003_projecttranslation`
- `services`: `0001_initial` → `0004_servicecategorytranslation`
- `users`: `0001_initial` → `0003_user_token_version` (no migrations after `0003`)

---

## 3. Explicit Review of Key Migrations

1. **`calculator.0011_phase19_analytics_indexes`**
   - **Dependencies:** `('calculator', '0010_anonymoussession')`, `settings.AUTH_USER_MODEL`.
   - **Operations:** Adds 5 non-blocking B-tree indexes (`calchist_created_at_idx`, `calchist_city_idx`, `calchist_sys_type_idx`, `calchist_bat_type_idx`, `energycard_created_at_idx`).
   - **Data-Loss Risk:** None (index creation only). Note: On large PostgreSQL tables, standard `AddIndex` acquires a `SHARE` lock (blocks writes briefly while building the index); for current/initial Production scale this is sub-second.

2. **`calculator.0012_phase19_7_catalog_multilingual_names`**
   - **Dependencies:** `('calculator', '0011_phase19_analytics_indexes')`.
   - **Operations:** Adds `name_ar` (`CharField(blank=True, default="", max_length=150/100)`) to `Appliance`, `ApplianceCategory`, `ApplianceVariant`, `SolarPanel`, and `name_en` (`blank=True, default="", max_length=150`) to `SolarPanel`.
   - **Data-Loss Risk:** None (additive nullable-safe columns with `default=""`).

3. **`users.0003_user_token_version`**
   - **Dependencies:** `('users', '0002_alter_user_role')`.
   - **Operations:** Adds `token_version = PositiveIntegerField(default=1)` to `User`.
   - **Data-Loss Risk:** None (additive column with `default=1`; existing users receive `token_version=1` cleanly).

---

## 4. Production Migration Deployment Plan

1. **Pre-Migration Backup (Mandatory):**
   - Run `AbrEnergy/scripts/backup_db.sh` (executes `pg_dump | gzip > /app/backups/database/backup_<DATE>.sql.gz`).
   - Verify the `.sql.gz` file is non-empty and passes `gzip -t`.
2. **Pre-Flight Check:**
   - `python manage.py showmigrations --list --settings=config.settings.production`
   - `python manage.py migrate --plan --settings=config.settings.production`
3. **Migration Execution Order:**
   - Put application in maintenance or stop `celery_worker` / `celery_beat` briefly if schema changes affect active tasks.
   - Run `python manage.py migrate --noinput --settings=config.settings.production` (Django resolves the dependency graph deterministically: `users.0003` and `calculator.0011` → `0012`).
4. **Post-Migration Verification:**
   - `python manage.py showmigrations --list --settings=config.settings.production` (confirm zero `[ ]` items).
   - `python manage.py check --deploy --settings=config.settings.production`
   - `GET /api/v1/health/` returns `200 OK`.
5. **Rollback Limitations:**
   - **Additive columns/indexes (`0011`, `0012`, `0003`):** Reversible via `python manage.py migrate <app> <previous_migration>` ONLY if no new code/data relies on `token_version` or `name_ar`/`name_en`.
   - **Data-bearing or destructive rollbacks:** Reversing `0003` or `0012` drops those columns and any values written after deploy; full point-in-time recovery requires restoring the pre-migration PostgreSQL dump from Step 1.
