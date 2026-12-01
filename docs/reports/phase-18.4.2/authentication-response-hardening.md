# Phase 18.4.2 — Authentication Response Hardening (AUD-05)

## 1. Summary
Browser authentication endpoints (`/api/v1/auth/login/`, `/api/v1/auth/register/`, and cookie-mode `/api/v1/auth/refresh/`) no longer expose raw `access` or `refresh` JWT strings in JSON response bodies. Authentication in browsers relies exclusively on `HttpOnly`, `SameSite=Lax`, `Secure` (when `DEBUG=False`) cookies with strict Django CSRF enforcement on state-changing requests.

## 2. Browser vs. Non-Browser Client Compatibility Policy

### Why Header-Based Client Detection Is Rejected
Trusting a client-supplied header (such as `User-Agent` or `X-Client-Type`) on `/api/v1/auth/login/` to decide whether to return raw JWTs in JSON is insecure: any script executing in a browser context (e.g., via XSS) or any CORS-permitted caller could supply the header and extract raw JWTs from the JSON response.

### Implemented Explicit Endpoint Separation
| Client Type | Login / Token Issuance | Refresh | API Authentication | Cookies Set | Raw JWT in JSON |
|---|---|---|---|---|---|
| **Browser (SPA)** | `POST /api/v1/auth/login/` & `POST /api/v1/auth/register/` | `POST /api/v1/auth/refresh/` (cookie + `X-CSRFToken`) | `abarenergy_access_token` (`HttpOnly`) + `X-CSRFToken` | Yes (`HttpOnly`, `SameSite=Lax`, `Secure=not DEBUG`) | **No** |
| **Non-Browser (CLI / Mobile / API)** | `POST /api/v1/auth/token/` (`BearerTokenObtainPairView`) | `POST /api/v1/auth/token/refresh/` (`BearerTokenRefreshView`) or `POST /api/v1/auth/refresh/` with `{"refresh": "..."}` | `Authorization: Bearer <access>` (`CookieJWTAuthentication`) | No (on `/token/` & `/token/refresh/`) | **Yes** |

### Backward-Compatible Migration Plan for Existing Bearer Integrators
1. Existing Bearer API clients calling `Authorization: Bearer <token>` on all protected endpoints remain **100% compatible** without changes (`CookieJWTAuthentication.authenticate` checks `Authorization: Bearer` first).
2. Integrators that previously obtained tokens from `POST /api/v1/auth/login/` JSON responses must migrate their token-acquisition URL to `POST /api/v1/auth/token/` (and refresh to `POST /api/v1/auth/token/refresh/` or body-based `POST /api/v1/auth/refresh/`).
3. If an even stricter separation is needed in the future, `/api/v1/auth/token/` can be gated by OAuth2 client credentials or API-versioned under `/api/v2/auth/`.

## 3. Code Changes
- **Backend Views (`AbrEnergy/apps/users/api/v1/views/auth.py`):**
  - `RegisterView.create`: Returns `{"user": UserSerializer(user).data}` (`201`); issues `abarenergy_access_token` and `abarenergy_refresh_token` `HttpOnly` cookies.
  - `CustomTokenObtainPairView.post`: Pops `"access"` and `"refresh"` from `response.data`, issues `HttpOnly` cookies, and returns `{"user": UserSerializer(user).data}` (`200`).
  - `CookieTokenRefreshView.post`: When `cookie_refresh and not body_refresh`, enforces CSRF, rotates cookies, and returns `{"detail": "Token refreshed"}` (`200`) with no raw JWTs in JSON. When `body_refresh` is explicitly supplied, preserves JSON token response for non-browser callers.
  - Added `BearerTokenObtainPairView` and `BearerTokenRefreshView` for explicit non-browser Bearer clients.
- **Backend URLs (`AbrEnergy/apps/users/api/v1/urls/auth_urls.py`):**
  - Added `path("token/", auth.BearerTokenObtainPairView.as_view(), name="token-obtain")` and `path("token/refresh/", auth.BearerTokenRefreshView.as_view(), name="token-refresh")`.
- **Frontend (`abr-energy-frontend/src/app/[locale]/(auth)/login/page.tsx`, `register/page.tsx`, `src/api/index.ts`):**
  - Updated `login` and `register` pages to call `setAuth(user)` without reading `access`/`refresh`/`tokens` from `res.data`.
  - Updated `authApi.logout` to accept optional `refresh` parameter (`{}` for cookie logout).
  - Verified `localStorage` and `sessionStorage` never store or read JWTs (`auth-store.ts`, `axios.ts`).

## 4. Verification Results
All 7 required assertions in `TestPhase1842AuthResponseHardening` (`AbrEnergy/apps/calculator/tests/test_phase18_4_2_hardening_and_isolation.py`) passed against PostgreSQL (`EXIT_CODE=0`):
1. Browser Register omits `access`, `refresh`, `tokens` from JSON and sets `HttpOnly`, `Secure`, `SameSite=Lax` cookies.
2. Browser Login omits `access`, `refresh`, `tokens` from JSON and sets `HttpOnly`, `Secure`, `SameSite=Lax` cookies.
3. Cookie Refresh omits raw JWTs from JSON, rotates cookies, rejects replayed old refresh cookie (`401`), and enforces CSRF (`403` without `X-CSRFToken`).
4. Logout with CSRF clears cookies and blacklists the refresh token.
5. Non-browser Bearer client compatibility verified via `/api/v1/auth/token/` -> `Authorization: Bearer` -> `/api/v1/auth/token/refresh/`.
6. `caplog` at `DEBUG` level confirms raw access/refresh token values never appear in application logs.
