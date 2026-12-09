# Phase 23.5 — Production Environment & Operations Readiness

**Date:** 2026-12-08  
**Scope:** Audit of `config/settings/base.py`, `config/settings/production.py`, `docker-compose.prod.yml`, `scripts/`, and operational readiness. (No secret values are printed; Production/Staging servers are not accessible from this environment.)

---

## 1. Deployment Configuration Audit

| Setting / Component | Verified Configuration | Production Requirement | Status |
|---|---|---|---|
| `SECRET_KEY` | `production.py:7` calls `assert_production_secret(SECRET_KEY)` to fail fast if insecure default is used | Must be a strong random secret in `.env` | **PASS (Code)** / **NOT VERIFIED (Prod Env)** |
| `DEBUG` | `production.py:3` hardcodes `DEBUG = False` | Must remain `False` | **PASS (Code)** |
| `ALLOWED_HOSTS` | `base.py:27` env-driven CSV (default `localhost,127.0.0.1`) | Set to exact Production domain(s) | **NOT VERIFIED (Prod Env)** |
| `CORS_ALLOWED_ORIGINS` | `base.py:213` env-driven CSV | Set to exact `https://` Frontend origin(s) | **NOT VERIFIED (Prod Env)** |
| `CSRF_TRUSTED_ORIGINS` | `base.py:231` env-driven CSV | Set to exact `https://` Frontend & API origin(s) | **NOT VERIFIED (Prod Env)** |
| Database (`PostgreSQL`) | `docker-compose.prod.yml` uses `postgres:16-alpine`; `psycopg2-binary` in `production.txt` | Strong `DB_PASSWORD`, persistent `postgres_data` volume | **NOT VERIFIED (Prod Env)** |
| Static & Media Storage | `docker-compose.prod.yml` mounts `static_volume` & `media_volume` to `django` and `nginx` | Verify Nginx permissions & disk monitoring | **NOT VERIFIED (Linux/Prod)** |
| JWT & Cookie Settings | `production.py:10-16`: `SECURE_SSL_REDIRECT=True`, `SECURE_HSTS_SECONDS=31536000`, `SESSION_COOKIE_SECURE=True`, `CSRF_COOKIE_SECURE=True`, `SECURE_PROXY_SSL_HEADER=("HTTP_X_FORWARDED_PROTO", "https")` | Terminate TLS at reverse proxy and forward `X-Forwarded-Proto: https` | **PASS (Code)** / **NOT VERIFIED (Prod Env)** |
| Cache & Rate Limiting | `production.py:21-26`: `RedisCache` at `REDIS_URL` shared across 4 Gunicorn workers | Verify Redis connectivity and `NUM_PROXIES=1` | **NOT VERIFIED (Linux/Prod)** |
| Logging & Sentry | `production.py:29-39`: optional `sentry_sdk` via `SENTRY_DSN` | Configure `SENTRY_DSN` & log rotation on host | **NOT VERIFIED (Prod Env)** |
| Health Checks | `GET /api/v1/health/` (checks DB, returns `503` if down); `docker-compose.prod.yml` probes `django` & `nginx` | Verify `200 OK` after startup | **PASS (Code/Test)** / **NOT VERIFIED (Docker)** |
| Backup & Restore | `AbrEnergy/scripts/backup_db.sh` & `backup_media.sh` present | Schedule cron + off-site sync + test restore | **NOT VERIFIED (Prod Env)** |
| Frontend Deployment | `abr-energy-frontend/` has **no `Dockerfile`** and is not in `docker-compose.prod.yml` | Deploy Next.js (`npm run build && npm start`) behind Nginx with `NEXT_PUBLIC_API_URL` & `NEXT_PUBLIC_SITE_URL` | **BLOCKED / ACTION REQUIRED** |

---

## 2. Operator Pre-Go-Live Checklist

1. Provision Linux host with Docker, Docker Compose, and Node.js (or add a Frontend `Dockerfile`).
2. Populate Production `.env` (`SECRET_KEY`, `DB_*`, `ALLOWED_HOSTS`, `CORS_ALLOWED_ORIGINS`, `CSRF_TRUSTED_ORIGINS`, `REDIS_URL`, `SITE_URL`, `NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_SITE_URL`, optional `SENTRY_DSN`).
3. Build and start Backend stack (`docker compose -f AbrEnergy/docker-compose.prod.yml up -d --build`) and verify `/api/v1/health/` = `200 OK`.
4. Run pre-migration backup (`backup_db.sh`), `migrate --noinput`, and `showmigrations --list`.
5. Seed initial catalog/admin if deploying fresh (`seed_calculator_foundation`, `import_iran_cities`, `sync_iran_city_zones`) — do not overwrite existing Production data.
6. Verify PDF rendering (`fa`/`ar`/`en`) inside Linux `django` container.
7. Run live smoke test against Production HTTPS domain (login, calculator, PDF, Energy Card, `/admin/analytics`, `/admin/seo`).
8. Verify automated `backup_db.sh` / `backup_media.sh` cron and perform one restore drill on Staging.
