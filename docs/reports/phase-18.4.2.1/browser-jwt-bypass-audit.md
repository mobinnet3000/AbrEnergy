# Phase 18.4.2.1 — Browser JWT Bypass Audit

**Classification:** **BLOCKER**  
**Scope:** Read-only audit of Phase 18.4.2 authentication endpoints, `CookieJWTAuthentication`, CSRF, CORS, frontend auth flows, and test/log artifacts.

---

## 1. Executive Verdict

**BLOCKER:** Although Phase 18.4.2 removed raw `access` and `refresh` JWTs from `/api/v1/auth/login/`, `/api/v1/auth/register/`, and cookie-mode `/api/v1/auth/refresh/`, **a browser JavaScript execution context can still obtain raw `access` and `refresh` JWTs using ordinary user credentials (`email` + `password`)** by calling:
1. `POST /api/v1/auth/token/` (`BearerTokenObtainPairView`)
2. `POST /api/v1/auth/token/refresh/` (`BearerTokenRefreshView`)
3. `POST /api/v1/auth/refresh/` (`CookieTokenRefreshView`) when supplying `{"refresh": "..."}` in the JSON body.

Because `CookieJWTAuthentication.authenticate()` (`AbrEnergy/apps/users/authentication.py:28-31`) accepts `Authorization: Bearer <token>` on all protected endpoints, any XSS payload, malicious browser extension, or CORS-allowed origin can acquire raw JWTs, exfiltrate them, and bypass `HttpOnly` cookie protections and CSRF enforcement.

---

## 2. Inspected Implementations & Line References

- **URL Routing:** `AbrEnergy/apps/users/api/v1/urls/auth_urls.py:6-16`
  - `path("register/", auth.RegisterView.as_view(), name="register")` (line 8)
  - `path("login/", auth.CustomTokenObtainPairView.as_view(), name="login")` (line 9)
  - `path("token/", auth.BearerTokenObtainPairView.as_view(), name="token-obtain")` (line 10)
  - `path("token/refresh/", auth.BearerTokenRefreshView.as_view(), name="token-refresh")` (line 11)
  - `path("logout/", auth.LogoutView.as_view(), name="logout")` (line 12)
  - `path("refresh/", auth.CookieTokenRefreshView.as_view(), name="refresh")` (line 13)
- **Views (`AbrEnergy/apps/users/api/v1/views/auth.py`):**
  - `RegisterView.create` (lines 116-143): sets `HttpOnly`, `Secure=not DEBUG`, `SameSite=Lax` cookies; returns `{"user": ...}` only.
  - `CustomTokenObtainPairView.post` (lines 146-165): pops `"access"` and `"refresh"` from `response.data`, sets `HttpOnly` cookies, returns `{"user": ...}` only.
  - `BearerTokenObtainPairView.post` (lines 168-183): inherits `TokenObtainPairView` (`AllowAny` default from SimpleJWT), uses `CustomTokenObtainPairSerializer` and `AuthAnonRateThrottle`. **No** client-identity check, **no** CSRF check, **no** non-browser credential gate. Returns raw `access`, `refresh`, and `user` in JSON.
  - `BearerTokenRefreshView` (lines 186-188): inherits `TokenRefreshView` directly with `AuthAnonRateThrottle`. Returns raw `access` and `refresh` in JSON.
  - `CookieTokenRefreshView.post` (lines 191-218): if `cookie_refresh and not body_refresh` (line 197), enforces CSRF and returns `{"detail": "Token refreshed"}` with rotated cookies. Otherwise (when `{"refresh": "..."}` is sent in body), skips `enforce_csrf` and returns `Response(validated, status=status.HTTP_200_OK)` containing raw `access` and `refresh` (line 218).
- **Authentication (`AbrEnergy/apps/users/authentication.py:22-40`):**
  - `CookieJWTAuthentication.authenticate` checks `self.get_header(request)` first (lines 29-31); if `Authorization: Bearer <token>` is present, it authenticates via `JWTAuthentication.authenticate()` without CSRF enforcement.
- **CORS & CSRF (`AbrEnergy/config/settings/base.py:212-240`):**
  - `CORS_ALLOWED_ORIGINS` defaults to `http://localhost:3000,http://localhost:3001` (lines 212-216).
  - `CORS_ALLOW_CREDENTIALS = True` (line 219).
  - `CSRF_COOKIE_HTTPONLY = True`, `CSRF_COOKIE_SAMESITE = "Lax"` (lines 227-228).
- **Frontend (`abr-energy-frontend/src/`):**
  - `src/api/axios.ts:5-101`: uses `withCredentials: true`, fetches `/auth/csrf/`, sends `X-CSRFToken`, refreshes via `POST /auth/refresh/` with `{}`.
  - `src/stores/auth-store.ts:40-101`: removes `access_token` and `refresh_token` from `localStorage`; stores only `abarenergy_has_session = '1'`.
  - `src/app/[locale]/(auth)/login/page.tsx:37-39` and `register/page.tsx:43-44`: call `/auth/login/` and `/auth/register/` and pass `user` to `setAuth(user)` without reading tokens.
  - `src/api/index.ts:21-24`: `authApi.refresh(refresh: string)` still exists as a helper calling `POST /auth/refresh/` with `{ refresh }`, though unused by `axios.ts`.

---

## 3. Answers to Required Audit Questions

1. **Can a normal browser execute a `fetch` or Axios request to `/api/v1/auth/token/` using ordinary credentials and receive raw JWT values?**  
   **Yes.** `BearerTokenObtainPairView` accepts `{ "email": "...", "password": "..." }` from any HTTP client, including browser `fetch`/`axios`, and returns `{"refresh": "<jwt>", "access": "<jwt>", "user": {...}}` with `200 OK`.
2. **Can browser JavaScript call `/api/v1/auth/token/refresh/` and retrieve a raw refreshed JWT?**  
   **Yes.** `BearerTokenRefreshView` accepts `{"refresh": "<jwt>"}` and returns raw `access` and `refresh` JWTs in JSON.
3. **Are these endpoints protected by an actual security boundary, or merely naming/docs/CORS?**  
   **Merely naming, docstrings, and documentation.** There is no cryptographic, credential, or network-level boundary separating browser callers from non-browser callers on `/api/v1/auth/token/` or `/api/v1/auth/token/refresh/`.
4. **Can an attacker call these endpoints through same-origin JS, browser extensions, XSS, or another browser execution context?**  
   **Yes.** Any same-origin script (e.g. XSS), browser extension with host access, or origin in `CORS_ALLOWED_ORIGINS` can call `/api/v1/auth/token/`, `/api/v1/auth/token/refresh/`, and body-mode `/api/v1/auth/refresh/`, read the raw JWTs, and use `Authorization: Bearer <access>` to call any protected endpoint.
5. **Does CORS prevent reading the response, and if so, is that the only protection?**  
   CORS only blocks *untrusted third-party origins* not in `CORS_ALLOWED_ORIGINS` from reading the response. For the SPA's own origin(s) (which are same-origin or in `CORS_ALLOWED_ORIGINS`), CORS allows reading the response. CORS is not authentication or authorization and does not defend against XSS or extensions.
6. **Can the browser obtain raw JWTs through any alternative authentication, refresh, or compatibility endpoint?**  
   **Yes:** `POST /api/v1/auth/token/`, `POST /api/v1/auth/token/refresh/`, and `POST /api/v1/auth/refresh/` (when `{"refresh": "..."}` is passed in the JSON body).
7. **Do frontend bundles, API clients, `localStorage`, or `sessionStorage` contain any remaining raw JWT handling?**  
   Runtime auth flows (`axios.ts`, `auth-store.ts`, `login/page.tsx`, `register/page.tsx`) do **not** read or store raw JWTs in `localStorage` or `sessionStorage`. Minor dead/legacy code remains: `authApi.refresh(refresh: string)` in `src/api/index.ts:21-24` and `tokens` / `setTokens` types in `src/stores/auth-store.ts:20,26,53-61`.
8. **Are raw JWT values excluded from logs, exceptions, telemetry, and test artifacts?**  
   **Yes** in the inspected code and Phase 18.4.2 artifacts: `test_raw_tokens_do_not_appear_in_application_logs` (`test_phase18_4_2_hardening_and_isolation.py:183-215`) verified `caplog` at `DEBUG` level; `ActivityLogMiddleware` and `custom_exception_handler` do not log `Authorization` or cookies; and no `eyJ` JWT strings appear in `docs/reports/phase-18.4.2/evidence/` text/JSON logs.

---

## 4. Concrete Threat Matrix

| Client | Endpoint | Can call? | Can obtain raw JWT? | Security boundary |
|---|---|---|---|---|
| **Browser (SPA / Same-Origin JS / XSS)** | `POST /api/v1/auth/login/` | Yes | **No** (cookies only) | Server pops `access`/`refresh` from JSON (`views/auth.py:154-155`) |
| **Browser (SPA / Same-Origin JS / XSS)** | `POST /api/v1/auth/register/` | Yes | **No** (cookies only) | Server omits tokens from JSON (`views/auth.py:135-138`) |
| **Browser (SPA / Same-Origin JS / XSS)** | `POST /api/v1/auth/refresh/` (cookie mode) | Yes (with `X-CSRFToken`) | **No** (cookies only) | `is_cookie_flow` branch returns `{"detail": "Token refreshed"}` + CSRF (`views/auth.py:197-217`) |
| **Browser (Same-Origin JS / XSS / Extension / Allowed Origin)** | `POST /api/v1/auth/token/` | **Yes** | **YES (`access` + `refresh`)** | **NONE** (only `AllowAny` + `AuthAnonRateThrottle` `10/min`) |
| **Browser (Same-Origin JS / XSS / Extension / Allowed Origin)** | `POST /api/v1/auth/token/refresh/` | **Yes** (with refresh token) | **YES (`access` + `refresh`)** | **NONE** (only `AllowAny` + `AuthAnonRateThrottle` `10/min`) |
| **Browser (Same-Origin JS / XSS / Extension / Allowed Origin)** | `POST /api/v1/auth/refresh/` (body `{"refresh": ...}`) | **Yes** (with refresh token) | **YES (`access` + `refresh`)** | **NONE** (`body_refresh` bypasses `is_cookie_flow` & CSRF at `views/auth.py:197-218`) |
| **Untrusted Cross-Origin Browser** | `POST /api/v1/auth/token/` | Preflight blocked by CORS | **No** (response unreadable due to CORS) | CORS `CORS_ALLOWED_ORIGINS` only (not an auth boundary) |
| **Non-Browser (CLI / Mobile / Server)** | `POST /api/v1/auth/token/` & `/token/refresh/` | Yes | Yes | Intended for non-browser, but indistinguishable from browser JS |
