# Phase 18.4.2.2.1 — Complete JWT Issuance Surface Audit

**Audit Type:** Independent Read-Only Security Acceptance Audit  
**Target:** `AbrEnergy` Backend & `abr-energy-frontend`  
**Classification:** **PASS** (No raw JWT issuance or exposure paths reachable from browser or API)

---

## 1. Repository-Wide Search Results

A full-repository search across `AbrEnergy/` (excluding migrations and `__pycache__`) was performed for:
`RefreshToken`, `AccessToken`, `TokenObtainPair`, `TokenRefresh`, `jwt.encode`, `SIMPLE_JWT`, `Authorization`, and `Bearer`.

### Production Code Matches
1. `AbrEnergy/apps/users/api/v1/views/auth.py`:
   - `RegisterView.create` (`RefreshToken.for_user(user)`) — sets `HttpOnly` cookies; returns `{"user": ...}` only.
   - `CustomTokenObtainPairView` (subclasses `TokenObtainPairView`) — pops `access` and `refresh` from `response.data`, sets `HttpOnly` cookies, returns `{"user": ...}` only.
   - `CookieTokenRefreshView` (subclasses `TokenRefreshView`) — enforces CSRF, rejects JSON `refresh` (`400`), reads `abarenergy_refresh_token` cookie, sets new `HttpOnly` cookies, returns `{"detail": "Token refreshed"}` only.
   - `LogoutView` — enforces CSRF, rejects JSON `refresh` (`400`), blacklists `RefreshToken(cookie_refresh)`, clears cookies.
2. `AbrEnergy/apps/users/api/v1/serializers/auth.py`:
   - `CustomTokenObtainPairSerializer(TokenObtainPairSerializer)` — adds `email`, `full_name`, `role` claims; consumed only by `CustomTokenObtainPairView`.
3. `AbrEnergy/apps/users/authentication.py`:
   - `CookieJWTAuthentication(JWTAuthentication)` — rejects any `Authorization` header (`401 AuthenticationFailed`), reads `abarenergy_access_token` cookie, enforces CSRF on unsafe methods.
4. `AbrEnergy/config/settings/base.py`:
   - `SIMPLE_JWT` configuration (`ACCESS_TOKEN_LIFETIME=15m`, `REFRESH_TOKEN_LIFETIME=7d`, `ROTATE_REFRESH_TOKENS=True`, `BLACKLIST_AFTER_ROTATION=True`, `AUTH_HEADER_TYPES=("Bearer",)`).
5. **No `jwt.encode` calls** exist anywhere in the backend.
6. **Legacy standalone scripts** (`AbrEnergy/test_api.py`, `AbrEnergy/test_customer.py`, `AbrEnergy/test_full.py`) are not wired into `config/urls.py` or any Django view and are unreachable via HTTP.

---

## 2. Endpoint Inventory & Exposure Analysis

| URL & Method | View & Auth Class | Permissions | Request Format | Response Format | Browser Callable? | Browser Readable? | Exposes Raw JWT? |
|---|---|---|---|---|---|---|---|
| `POST /api/v1/auth/register/` | `RegisterView` (`CookieJWTAuthentication`) | `AllowAny` | JSON `{email, password, password_confirm, full_name, phone_number?}` | `201` `{"user": {...}}` + `Set-Cookie` (`HttpOnly`) | Yes | Yes (`user` JSON only) | **No** |
| `POST /api/v1/auth/login/` | `CustomTokenObtainPairView` (`TokenViewBase`: `()`) | `AllowAny` | JSON `{email, password}` | `200` `{"user": {...}}` + `Set-Cookie` (`HttpOnly`) | Yes | Yes (`user` JSON only) | **No** |
| `POST /api/v1/auth/refresh/` | `CookieTokenRefreshView` (`TokenViewBase`: `()`) | `AllowAny` + `enforce_csrf` | Empty `{}` + `abarenergy_refresh_token` cookie + `X-CSRFToken` (JSON `refresh` -> `400`) | `200` `{"detail": "Token refreshed"}` + `Set-Cookie` (`HttpOnly`) | Yes | Yes (`detail` only) | **No** |
| `POST /api/v1/auth/logout/` | `LogoutView` (`CookieJWTAuthentication`) | `AllowAny` + `enforce_csrf` | Empty `{}` + cookie + `X-CSRFToken` (JSON `refresh` -> `400`) | `200` `{"detail": "Successfully logged out"}` + cleared cookies | Yes | Yes | **No** |
| `POST /api/v1/auth/token/` | **Removed** (`auth_urls.py`) | — | — | `404 Not Found` | No | No | **No** |
| `POST /api/v1/auth/token/refresh/` | **Removed** (`auth_urls.py`) | — | — | `404 Not Found` | No | No | **No** |

---

## 3. Explicit Verification Checklist

- **`/api/v1/auth/token/` unavailable:** Verified (`404 Not Found` in `auth_urls.py`, pytest `test_04_and_05`, and Playwright E2E).
- **`/api/v1/auth/token/refresh/` unavailable:** Verified (`404 Not Found` in `auth_urls.py`, pytest `test_04_and_05`, and Playwright E2E).
- **`/api/v1/auth/refresh/` rejects JSON `refresh`:** Verified (`CookieTokenRefreshView.post` returns `400 Bad Request` if `request.data.get("refresh")` is present).
- **No alternate JWT issuance endpoint:** Verified across all `urls.py` and `views/` modules.
- **Login & registration never expose raw JWTs:** Verified in `RegisterView.create` and `CustomTokenObtainPairView.post`.
- **No sensitive tokens in logs or error responses:** `custom_exception_handler` formats DRF exceptions without echoing cookies/tokens; `ActivityLogMiddleware` and `privacy.py` do not log JWTs; `test_raw_tokens_do_not_appear_in_application_logs` passes.
