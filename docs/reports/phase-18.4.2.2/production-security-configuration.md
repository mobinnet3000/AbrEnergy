# Phase 18.4.2.2 — Production Security Configuration Audit

**Status:** **PASS** (with deployment-topology verification items noted)

---

## 1. Inspected Settings (`AbrEnergy/config/settings/base.py` & `production.py`)

| Setting | Value in `production.py` / `base.py` | Assessment |
|---|---|---|
| `DEBUG` | `False` (forced in `production.py:3`; default `False` in `base.py:25`) | **PASS** |
| `SECRET_KEY` | `assert_production_secret(SECRET_KEY)` fails fast if missing or `DEFAULT_INSECURE_SECRET` | **PASS** |
| `SECURE_SSL_REDIRECT` | `True` (`production.py:10`) | **PASS** |
| `SECURE_PROXY_SSL_HEADER` | `("HTTP_X_FORWARDED_PROTO", "https")` (`production.py:16`), `NUM_PROXIES=1` (`base.py:154`) | **PASS** (assumes single trusted nginx proxy) |
| `SESSION_COOKIE_SECURE` / `CSRF_COOKIE_SECURE` | `True` in `production.py:14-15`; `not DEBUG` in `base.py:226,236` | **PASS** |
| Auth Cookies (`abarenergy_access_token`, `abarenergy_refresh_token`, `abarenergy_anon_session`) | `HttpOnly=True`, `Secure=not settings.DEBUG`, `SameSite="Lax"`, narrow `Path` | **PASS** |
| `CSRF_COOKIE_HTTPONLY` / `CSRF_COOKIE_SAMESITE` | `True` / `"Lax"` (`base.py:227-228`) | **PASS** |
| `CORS_ALLOW_CREDENTIALS` / `CORS_EXPOSE_HEADERS` | `True` / `["Content-Type"]` (`Authorization` removed) | **PASS** |
| `CORS_ALLOWED_ORIGINS` / `CSRF_TRUSTED_ORIGINS` | Env-driven (`Csv()`), defaults `http://localhost:3000,http://localhost:3001` | **PASS** (must be set to HTTPS production origin in `.env`) |
| `ALLOWED_HOSTS` | Env-driven (`Csv()`), default `localhost,127.0.0.1` | **PASS** (must be set in `.env`) |
| `SECURE_HSTS_SECONDS` / `INCLUDE_SUBDOMAINS` / `PRELOAD` | `31536000` / `True` / `True` (`production.py:11-13`) | **NOTE**: Already configured in `production.py`; deployment team must confirm all subdomains support HTTPS before enabling HSTS preload in DNS/browser preload lists. |
| `CACHES` (Redis) | `RedisCache` on `REDIS_URL` (`production.py:21-26`) for shared DRF throttling across workers | **PASS** |
| `SENTRY_DSN` | Optional `sentry_sdk.init(...)` (`production.py:29-37`) | **NOTE**: Ensure `send_default_pii=False` (default) so cookies/headers are not sent to Sentry. |
| Database TLS | `postgresql` engine without `sslmode` in `base.py:106-118` | **NOTE**: If DB is not on localhost/private Docker network, configure PostgreSQL `sslmode=require` via deployment infrastructure. |
