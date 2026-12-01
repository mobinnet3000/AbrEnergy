# Phase 18.4.2.2.1 — Cookie & CSRF Independent Audit

**Audit Type:** Independent Read-Only Security Acceptance Audit  
**Inspected Files:**
- `AbrEnergy/config/settings/base.py`
- `AbrEnergy/config/settings/production.py`
- `AbrEnergy/apps/users/authentication.py`
- `AbrEnergy/apps/users/api/v1/views/auth.py`
- `AbrEnergy/apps/calculator/session.py`
- `abr-energy-frontend/src/api/axios.ts`

---

## 1. Middleware Ordering Verification (`base.py`)

`MIDDLEWARE` executes in the following exact order:
1. `corsheaders.middleware.CorsMiddleware`
2. `django.middleware.security.SecurityMiddleware`
3. `django.contrib.sessions.middleware.SessionMiddleware`
4. `django.middleware.common.CommonMiddleware`
5. `django.middleware.csrf.CsrfViewMiddleware`
6. `django.contrib.auth.middleware.AuthenticationMiddleware`
7. `django.contrib.messages.middleware.MessageMiddleware`
8. `django.middleware.clickjacking.XFrameOptionsMiddleware`
9. `apps.core.middleware.ActivityLogMiddleware`

Because DRF views use `CookieJWTAuthentication` (not `SessionAuthentication`), `CsrfViewMiddleware` does not reject unauthenticated/non-session-authenticated DRF requests on its own; instead, CSRF validation is enforced inside `CookieJWTAuthentication.authenticate()` (`enforce_csrf(request)`) and explicitly in `CookieTokenRefreshView.post()`, `LogoutView.post()`, and `get_valid_anonymous_session()`.

---

## 2. Cookie Attributes & Production Settings

| Cookie | `HttpOnly` | `Secure` (Prod `DEBUG=False`) | `SameSite` | `Path` | `Domain` | Clearing Mechanism |
|---|---|---|---|---|---|---|
| `abarenergy_access_token` | `True` | `True` (`not settings.DEBUG`) | `Lax` | `/api/v1/` | `AUTH_COOKIE_DOMAIN or None` | `_clear_auth_cookies()` (`delete_cookie` with matching `path`, `samesite`, `domain`) |
| `abarenergy_refresh_token` | `True` | `True` (`not settings.DEBUG`) | `Lax` | `/api/v1/auth/` | `AUTH_COOKIE_DOMAIN or None` | `_clear_auth_cookies()` (`delete_cookie` with matching `path`, `samesite`, `domain`) |
| `abarenergy_anon_session` | `True` | `True` (`not settings.DEBUG`) | `Lax` | `/api/v1/` | `AUTH_COOKIE_DOMAIN or None` | `clear_anonymous_session_cookie()` (`delete_cookie` with matching `path`, `samesite`, `domain`) |
| `csrftoken` | `True` (`CSRF_COOKIE_HTTPONLY = True`) | `True` (`production.py` & `not DEBUG`) | `Lax` | `/` (Django default) | `CSRF_COOKIE_DOMAIN` | Managed by Django |
| `sessionid` | `True` | `True` (`production.py` & `not DEBUG`) | `Lax` | `/` (Django default) | `SESSION_COOKIE_DOMAIN` | Managed by Django |

### Production Hardening (`production.py`)
- `DEBUG = False`
- `assert_production_secret(SECRET_KEY)` prevents booting with `DEFAULT_INSECURE_SECRET`.
- `SECURE_SSL_REDIRECT = True`, `SECURE_HSTS_SECONDS = 31536000`, `SECURE_HSTS_INCLUDE_SUBDOMAINS = True`, `SECURE_HSTS_PRELOAD = True`, `SECURE_PROXY_SSL_HEADER = ("HTTP_X_FORWARDED_PROTO", "https")`.
- `CORS_ALLOW_CREDENTIALS = True`, `CORS_EXPOSE_HEADERS = ["Content-Type"]` (`"Authorization"` removed).

---

## 3. CSRF Validation Behavior Across Flows

- **CSRF Token Issuance:** `GET /api/v1/auth/csrf/` (`csrf_token_view`) is decorated with `@ensure_csrf_cookie` and returns `{"csrfToken": get_token(request)}`. Because `CSRF_COOKIE_HTTPONLY = True`, browser JS cannot read `csrftoken` from `document.cookie` and instead obtains it from this endpoint, caching it in memory (`axios.ts::cachedCsrfToken`) and resetting on login/logout (`resetCsrfTokenCache()`).
- **Unsafe Cookie-Authenticated Requests:** `CookieJWTAuthentication.authenticate()` calls `enforce_csrf(request)` for every method not in `("GET", "HEAD", "OPTIONS", "TRACE")`. Missing or invalid `X-CSRFToken` raises `PermissionDenied` (`403 Forbidden`).
- **Refresh & Logout:** Both `CookieTokenRefreshView.post()` and `LogoutView.post()` call `enforce_csrf(request)` unconditionally as their first action.
- **Anonymous Session Unsafe Requests:** `get_valid_anonymous_session()` calls `enforce_csrf(request)` on unsafe methods before accepting `abarenergy_anon_session`.
- **Login & Registration (`FIND-01` — Low):** `CustomTokenObtainPairView.post()` and `RegisterView.create()` do not explicitly call `enforce_csrf(request)`. While `axios.ts` attaches `X-CSRFToken` on all unsafe requests, an unauthenticated cross-site form/fetch could trigger login/registration without CSRF (login CSRF). This does not allow reading any response or extracting JWTs, and is classified as Low severity.

---

## 4. Can Cookie Auth Bypass CSRF via Ordering or Middleware?

- **No** for all authenticated endpoints, refresh, logout, and anonymous-session-backed unsafe operations: `CookieJWTAuthentication` is the sole DRF authentication class and runs `enforce_csrf` before returning `(user, validated_token)`. No middleware or custom auth class short-circuits `enforce_csrf`.
