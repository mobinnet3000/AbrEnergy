# Phase 18.4 — Cookie Authentication & Production Verification

## 1. Backend Authentication & CSRF Matrix (`CookieJWTAuthentication`)
Verified in `AbrEnergy/apps/calculator/tests/test_phase18_4_security_auth_audit.py::TestPhase184CookieAuthAndCsrfMatrix`:

| # | Scenario | Expected | Verified Result |
|---|---|---|---|
| 1 | Login (`POST /api/v1/auth/login/`) | Sets `abarenergy_access_token` & `abarenergy_refresh_token` (`HttpOnly`, `SameSite=Lax`, `Secure` when `DEBUG=False`) | PASS (200) |
| 2 | Register (`POST /api/v1/auth/register/`) | Sets Access & Refresh `HttpOnly` cookies | PASS (201) |
| 3 | Valid request with Access Cookie | Authenticates user | PASS (200) |
| 4 | Request without Cookie | Rejects unauthenticated request | PASS (401) |
| 5 | Request with expired Access Cookie | Rejects expired JWT | PASS (401) |
| 6 | Request with tampered Access Cookie | Rejects invalid signature | PASS (401) |
| 7 | `POST` with Access Cookie, no CSRF | Rejects with CSRF Failed | PASS (403) |
| 8 | `PUT` with Access Cookie, no CSRF | Rejects with CSRF Failed | PASS (403) |
| 9 | `PATCH` with Access Cookie, no CSRF | Rejects with CSRF Failed | PASS (403) |
| 10 | `DELETE` with Access Cookie, no CSRF | Rejects with CSRF Failed | PASS (403) |
| 11 | Unsafe request WITH valid `X-CSRFToken` | Succeeds | PASS (200) |
| 12 | Refresh (`POST /api/v1/auth/refresh/`) with Cookie + CSRF | Issues new Access & Refresh cookies | PASS (200) |
| 13 | Reuse of previous Refresh Cookie after rotation | Rejected (blacklisted) | PASS (401) |
| 14 | Logout (`POST /api/v1/auth/logout/`) with CSRF | Blacklists refresh token & clears cookies | PASS (200) |
| 15 | Refresh after Logout | Rejected (blacklisted) | PASS (401) |
| 16 | Cookie deletion attributes | Empty value, matching `path` & `samesite` | PASS |
| 17 | Independent `Authorization: Bearer` | Authenticates without CSRF | PASS (200) |
| 18 | Bearer + Cookie (same user) | Authenticates deterministically | PASS (200) |
| 19 | Bearer (User B) + Cookie (User A) | Deterministically authenticates User B (Bearer precedence) | PASS (200, User B) |
| 20 | Invalid Bearer + Valid Cookie (User A) | Fails with 401 (no silent fallback to Cookie) | PASS (401) |

## 2. Frontend Hardening (`axios.ts` & `auth-store.ts`)
- **`axios.ts`**:
  - `withCredentials: true`, `X-CSRFToken` fetched via `GET /api/v1/auth/csrf/` and cached in memory (`ensureCsrfToken()` with in-flight deduplication).
  - Concurrent `401` responses are queued via `isRefreshing` + `failedQueue` so `/auth/refresh/` is called once (no refresh storm / loop).
  - Added `/auth/logout` to `isAuthEndpoint` to prevent refresh loops on logout.
  - Guarded redirect on refresh failure so `/login` and `/register` do not loop.
  - Removed `abarenergy_session_id` generation and `X-Session-ID` header; cleans up any legacy `abarenergy_session_id` from `localStorage`.
- **`auth-store.ts`**:
  - Calls `clearCsrfCache()` (lazy `resetCsrfTokenCache()`) on `setAuth`, `setTokens`, and `logout` so stale CSRF tokens are never reused across auth state transitions.
  - Zero JWTs stored in `localStorage`.

## 3. Production Deployment Topology & Settings Audit

### Scenario A: Cross-Subdomain (`https://abarenergy.ir` + `https://api.abarenergy.ir`)
- **Same-Site Status:** Both share eTLD+1 `abarenergy.ir`, so `SameSite=Lax` cookies are sent on `fetch`/`axios` requests with `withCredentials: true`.
- **Required Env Vars (`.env.prod`):**
  - `DEBUG=False`
  - `SECRET_KEY=<strong-random-secret>` (enforced by `assert_production_secret` in `production.py`)
  - `ALLOWED_HOSTS=api.abarenergy.ir`
  - `CORS_ALLOWED_ORIGINS=https://abarenergy.ir`
  - `CSRF_TRUSTED_ORIGINS=https://abarenergy.ir,https://api.abarenergy.ir`
  - `AUTH_COOKIE_DOMAIN=` (leave unset/None for host-only cookies on `api.abarenergy.ir`, which is most secure; or `.abarenergy.ir` if cookies must be shared)
  - `SECURE_SSL_REDIRECT=True`, `SECURE_PROXY_SSL_HEADER=("HTTP_X_FORWARDED_PROTO", "https")` (already set in `production.py`).
- **Reverse Proxy (Nginx):** Must forward `Host`, `X-Forwarded-Proto https`, and `X-Forwarded-For` (single proxy -> `NUM_PROXIES=1`).

### Scenario B: Same-Origin Reverse Proxy (`https://abarenergy.ir` + `https://abarenergy.ir/api/v1/`)
- `CORS_ALLOWED_ORIGINS=https://abarenergy.ir`
- `CSRF_TRUSTED_ORIGINS=https://abarenergy.ir`
- `AUTH_COOKIE_DOMAIN=` (host-only)
- Works seamlessly with `SameSite=Lax`, `HttpOnly=True`, `Secure=True`, `CSRF_COOKIE_HTTPONLY=True`.
