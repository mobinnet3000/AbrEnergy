# Phase 18.4 — Rate Limiting & Abuse Resistance Audit

## 1. Configured Rate Limits (`AbrEnergy/config/settings/base.py` & `AbrEnergy/apps/core/throttles.py`)

| Endpoint Group | Anonymous | Authenticated |
|---|---:|---:|
| Card Sensitive Actions (`create`, `publish`, `revoke`, `regenerate-token`, `download`) | `15/minute` (`CardActionAnonRateThrottle`) | `15/minute` (`CardActionUserRateThrottle`) |
| Card Public & Read (`public_energy_card_detail`, `get_energy_card`, `gamification_progress`) | `60/minute` (`CardPublicAnonRateThrottle` / `CardReadAnonRateThrottle`) | `60/minute` (`CardPublicUserRateThrottle` / `CardReadUserRateThrottle`) |
| Auth & Password Reset (`login`, `register`, `refresh`, `password_reset_request`) | `10/minute` (`AuthAnonRateThrottle`) | — |

## 2. Bypass Resistance Findings
1. **Session / Cookie Rotation Bypass:** `AnonRateThrottle` keys on the client IP (`get_ident`), NOT on `X-Session-ID` or `abarenergy_anon_session`. Verified in `test_rate_limit_cannot_be_bypassed_by_cookie_or_xff_spoof`: rotating `abarenergy_anon_session` on every request still triggers `429 Too Many Requests`.
2. **`X-Forwarded-For` Spoofing:** `NUM_PROXIES = config("NUM_PROXIES", default=1, cast=int)` is configured in `base.py` for the single nginx reverse proxy (`docker-compose.prod.yml`). DRF reads the rightmost proxy-appended IP, so spoofing left-side `X-Forwarded-For` values does NOT bypass the throttle.
3. **Production Multi-Worker Cache (`production.py`):** `CACHES["default"]` uses `django.core.cache.backends.redis.RedisCache` (`REDIS_URL`), ensuring rate-limit counters are shared centrally across all Gunicorn workers. (Local dev `LocMemCache` is single-process only.)
4. **Infrastructure Dependency:** `NUM_PROXIES=1` assumes exactly one trusted reverse proxy in front of Django. If a CDN/load balancer (e.g. Cloudflare/ArvanCloud + Nginx = 2 proxies) is added in production, `NUM_PROXIES` must be updated via environment variable to match the real proxy count.
