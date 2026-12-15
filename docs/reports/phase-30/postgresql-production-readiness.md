# Phase 30 — PostgreSQL Production Readiness

## 1. Compatibility & Dependencies
- **Target OS:** Ubuntu 24.04 LTS (ships PostgreSQL 16 in official `apt` repositories).
- **Django:** `django>=5.2,<5.3` (`AbrEnergy/requirements/base.txt`) — officially supports PostgreSQL 13, 14, 15, 16, and 17.
- **Driver:** `psycopg2-binary>=2.9,<2.10` (`AbrEnergy/requirements/base.txt`) — compatible with Python 3.12 on Ubuntu 24.04 LTS.
- **Production Extras (`AbrEnergy/requirements/production.txt`):** `-r base.txt` + `sentry-sdk>=2.5,<3.0`. No conflicting pins with `base.txt`.
- **Python Version:** Local test environment uses Python `3.14.6`; Ubuntu 24.04 LTS default `python3` is `3.12.x`. All pinned dependencies in `base.txt` and `production.txt` are compatible with Python 3.12+.

## 2. Connection & Transaction Configuration (`config/settings/base.py`)
- `ENGINE`: `django.db.backends.postgresql`
- Env vars: `DB_ENGINE=postgresql`, `DB_NAME=abrenv_prod`, `DB_USER=abrenv_user`, `DB_PASSWORD`, `DB_HOST=127.0.0.1`, `DB_PORT=5432`.
- `ATOMIC_REQUESTS = True` (each HTTP request wrapped in a transaction).
- `CONN_MAX_AGE = 60` (persistent connections for 60s per Gunicorn worker/thread).
- `OPTIONS = {"connect_timeout": 10}`.

## 3. Connection Sizing & Pooling (Low-Traffic Single VPS)
- With Gunicorn `--workers 2 --threads 2`, max concurrent Django DB connections is `2 * 2 = 4` (well below PostgreSQL's default `max_connections = 100`).
- **PgBouncer is NOT required** at this scale; `CONN_MAX_AGE=60` provides sufficient connection reuse without extra daemon overhead.

## 4. Migration Status & Safety
- New migration generated in Phase 30: `apps/core/migrations/0004_alter_sitesettings_site_url.py` (updates `SiteSettings.site_url` default to `https://abarenergy.com`).
- **No migrations were executed** against any production database during Phase 30.
- Production migrations must only be run on the VPS via `manage.py migrate --settings=config.settings.production` after taking a `pg_dump` backup (`deploy/scripts/backup.sh`) and obtaining owner confirmation.

## 5. Backup & Restore Strategy
- Automated daily backup script at `deploy/scripts/backup.sh` uses `pg_dump -Fc` (compressed custom format) stored in `/var/backups/abarenergy/db/` with `chmod 600` and 30-day retention.
- Restore command: `pg_restore -h 127.0.0.1 -U abrenv_user -d abrenv_prod --clean --if-exists <backup.dump>`.
