# Phase 30 — Security Preflight Checklist

## 1. Backend Security Controls Verified
- `DEBUG = False` enforced in `AbrEnergy/config/settings/production.py`.
- `assert_production_secret(SECRET_KEY)` blocks booting with the dev secret (`insecure-dev-key-change-in-production`).
- `manage.py check --deploy --settings=config.settings.production` passes with **0 `security.W*` warnings**.
- `SECURE_SSL_REDIRECT = True`, `SECURE_HSTS_SECONDS = 31536000`, `SECURE_HSTS_INCLUDE_SUBDOMAINS = True`, `SECURE_HSTS_PRELOAD = True`.
- `SECURE_PROXY_SSL_HEADER = ("HTTP_X_FORWARDED_PROTO", "https")` + `NUM_PROXIES = 1`.
- Cookies (`access_token`, `refresh_token`, `abarenergy_anon_session`, `csrftoken`, `sessionid`): `HttpOnly=True`, `Secure=True`, `SameSite=Lax`, host-only (`Domain=None`).
- Redis-backed DRF throttling enabled across Gunicorn workers (`config/settings/production.py`).
- No real secrets, tokens, or passwords committed to Git or templates.

## 2. Nginx & Transport Security Verified
- HTTP (80) redirects 301 to `https://abarenergy.com`.
- `www.abarenergy.com` redirects 301 to `https://abarenergy.com`.
- Private API paths (`/api/v1/auth/`, `/users/`, `/admin/`, `/notifications/`, `/calculator/history/`, `/calculator/pdf/`) and `/admin/` explicitly disable proxy/browser caching (`no-store, no-cache, must-revalidate, private`).
- `.env` and `.env.production` permission target on VPS: `chmod 600`.
- PostgreSQL dedicated non-superuser role (`abrenv_user`) bound to `127.0.0.1:5432`.

## 3. VPS Firewall & OS Hardening (To Execute on VPS)
- Enable UFW allowing only `OpenSSH` (22), `Nginx Full` (80, 443).
- Keep PostgreSQL (`5432`), Redis (`6379`), Gunicorn (`8000`), and Next.js (`3000`) bound strictly to `127.0.0.1`.
- Run `bash /opt/abarenergy/deploy/scripts/preflight.sh` before starting services.
