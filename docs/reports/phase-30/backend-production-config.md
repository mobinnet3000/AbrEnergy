# Phase 30 — Backend Production Configuration (`AbrEnergy`)

## 1. Settings Architecture
- `config/settings/base.py`: Shared configuration loaded via `python-decouple`.
- `config/settings/production.py`: Imports `base.py`, enforces `DEBUG = False`, calls `assert_production_secret(SECRET_KEY)`, enables HTTPS/HSTS/proxy headers, configures Redis shared cache (`django.core.cache.backends.redis.RedisCache`), and configures structured `LOGGING` to `stderr` for systemd/journald.
- `config/settings/dev.py` & `config/settings/test.py`: Untouched so local development and automated test suites remain isolated.

## 2. Security & Domain Settings for `abarenergy.com`
Configured via `/opt/abarenergy/AbrEnergy/.env` (template at `deploy/.env.backend.production.example`):
- `ALLOWED_HOSTS=abarenergy.com,www.abarenergy.com,localhost,127.0.0.1`
- `CORS_ALLOWED_ORIGINS=https://abarenergy.com,https://www.abarenergy.com`
- `CSRF_TRUSTED_ORIGINS=https://abarenergy.com,https://www.abarenergy.com`
- `SITE_URL=https://abarenergy.com`
- `NUM_PROXIES=1` (Nginx directly in front of Gunicorn for `AnonRateThrottle` / `UserRateThrottle` IP resolution)

## 3. Cookie & JWT Configuration
- **Authentication:** `apps.users.authentication.CookieJWTAuthentication`
- **Access Cookie (`access_token`):** `HttpOnly=True`, `Secure=True` (`not DEBUG`), `SameSite="Lax"`, `Path="/api/v1/"`, `Domain=None` (host-only for `abarenergy.com`).
- **Refresh Cookie (`refresh_token`):** `HttpOnly=True`, `Secure=True`, `SameSite="Lax"`, `Path="/api/v1/auth/"`, `Domain=None`, `ROTATE_REFRESH_TOKENS=True`, `BLACKLIST_AFTER_ROTATION=True`.
- **Anonymous Session Cookie (`abarenergy_anon_session`):** `HttpOnly=True`, `Secure=True`, `SameSite="Lax"`, `Path="/api/v1/"`, `Domain=None`.
- **CSRF & Session Cookies:** `CSRF_COOKIE_SECURE=True`, `CSRF_COOKIE_HTTPONLY=True`, `CSRF_COOKIE_SAMESITE="Lax"`, `SESSION_COOKIE_SECURE=True`, `SESSION_COOKIE_HTTPONLY=True`, `SESSION_COOKIE_SAMESITE="Lax"`.
- **Proxy SSL:** `SECURE_PROXY_SSL_HEADER = ("HTTP_X_FORWARDED_PROTO", "https")` and `SECURE_SSL_REDIRECT = True`.

## 4. Static, Media & Logging
- `STATIC_URL = "/static/"`, `STATIC_ROOT = BASE_DIR / "staticfiles"` (served directly by Nginx).
- `MEDIA_URL = "/media/"`, `MEDIA_ROOT = BASE_DIR / "media"` (served directly by Nginx).
- `LOGGING` added to `config/settings/production.py` to stream `INFO`/`WARNING` logs with timestamps to `stderr` for `journalctl` capture without filesystem permission issues.
