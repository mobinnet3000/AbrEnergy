# Phase 18.4.1 — Cookie Authentication & Frontend Session Audit

**Files Audited:**
- `AbrEnergy/apps/users/authentication.py`
- `AbrEnergy/apps/users/api/v1/views/auth.py`
- `AbrEnergy/apps/users/api/v1/serializers/auth.py`
- `AbrEnergy/apps/users/models.py`
- `AbrEnergy/config/settings/base.py`
- `AbrEnergy/config/settings/production.py`
- `abr-energy-frontend/src/api/axios.ts`
- `abr-energy-frontend/src/stores/auth-store.ts`
- `abr-energy-frontend/src/stores/auth-store.test.ts`

---

## 1. Backend Cookie Auth & CSRF Controls

| Control | Implementation | Verification |
|---|---|---|
| **Login (`POST /api/v1/auth/login/`)** | `CustomTokenObtainPairView.post` (`auth.py:150-168`) | Sets `abarenergy_access_token` (`path="/api/v1/"`) and `abarenergy_refresh_token` (`path="/api/v1/auth/"`) as `HttpOnly`, `SameSite=Lax`, `Secure=not DEBUG`, optional `AUTH_COOKIE_DOMAIN`, plus `get_token(request)`. |
| **Register without `phone_number`** | `RegisterView.create` (`auth.py:124`) | Normalizes `(serializer.validated_data.get("phone_number") or "").strip() or None`. Compatible with `User.phone_number` (`unique=True, null=True, blank=True` in `users/models.py:14-21`), preventing `IntegrityError` on multiple registrations without phone numbers. |
| **Access Cookie + CSRF** | `CookieJWTAuthentication.authenticate` (`authentication.py:28-40`) | Checks `Authorization: Bearer` header first; if absent, reads `abarenergy_access_token` cookie, validates JWT, and enforces `CSRFCheck` on unsafe methods (`not in GET, HEAD, OPTIONS, TRACE`). |
| **Refresh Rotation & Reuse** | `CookieTokenRefreshView.post` (`auth.py:171-195`) + `SIMPLE_JWT` (`base.py:189-198`) | Enforces CSRF when using cookie refresh; `ROTATE_REFRESH_TOKENS=True` & `BLACKLIST_AFTER_ROTATION=True` issue new cookies and blacklist old refresh token. Reuse returns `401`. |
| **Logout** | `LogoutView.post` (`auth.py:198-221`) | Enforces CSRF on cookie logout, blacklists refresh token, clears both auth cookies (`_clear_auth_cookies`). |
| **Cookie / Bearer Conflict** | `CookieJWTAuthentication` + `session.py` | Bearer header takes deterministic precedence over access cookie (no silent fallback on invalid Bearer). Authenticated `request.user` takes deterministic precedence over `abarenergy_anon_session` (`get_valid_anonymous_session` returns `None`). |
| **Production Settings** | `production.py:3-17` | `DEBUG = False`, `assert_production_secret(SECRET_KEY)`, `SECURE_SSL_REDIRECT = True`, `SESSION_COOKIE_SECURE = True`, `CSRF_COOKIE_SECURE = True`, HSTS enabled. |

---

## 2. Frontend Auth & Race-Condition Controls

- **No JWTs in `localStorage`:** `auth-store.ts` (`setAuth`, `setTokens`, `logout`, `initialize`) explicitly removes `access_token` and `refresh_token` from `localStorage`.
- **CSRF Handling:** `axios.ts` caches CSRF token from `GET /api/v1/auth/csrf/` in memory (with `csrfPromise` deduplication) and attaches `X-CSRFToken` on unsafe methods. `auth-store.ts` clears the CSRF cache via `clearCsrfCache()` on `setAuth`, `setTokens`, and `logout`.
- **Concurrent 401 & Refresh Loop Prevention (`axios.ts:59-118`):**
  - `isAuthEndpoint` excludes `/auth/login`, `/auth/register`, `/auth/refresh`, `/auth/logout` from 401 refresh retries.
  - `originalRequest._retry` prevents infinite retry loops on a single request.
  - Concurrent 401 responses queue into `failedQueue` while `isRefreshing === true`, executing only a single `POST /auth/refresh/` call and replaying queued requests upon success or rejecting all on failure.
  - On refresh failure, `abarenergy_has_session` is removed and redirect to `/${locale}/login` is guarded by `!currentPath.includes('/login') && !currentPath.includes('/register')`.
- **Page Reload (`auth-store.ts:76-114`):** `initialize()` coalesces concurrent calls via `initPromise`, checks `abarenergy_has_session === '1'`, and restores user state from `GET /users/me/` using the `HttpOnly` cookie.

---

## 3. Test Coverage Assessment

- **Backend (`test_phase18_4_security_auth_audit.py`):** `test_full_cookie_auth_csrf_bearer_and_conflict_matrix` verifies Register, Login, Access Cookie, Expired/Tampered Access Cookie (401), CSRF failure on POST/PUT/PATCH/DELETE (403), CSRF success (200), Refresh rotation + old refresh reuse (401), Logout cookie clearing + refresh blacklist (401), Bearer standalone, Bearer+Cookie same user, Bearer(B)+Cookie(A) conflict, and invalid Bearer+valid Cookie(A) (401).
- **Frontend (`auth-store.test.ts`):** 6 unit tests verify unauthenticated init, `setAuth` without `localStorage` JWTs, session restoration via `/users/me/`, expired cookie handling, concurrent `initialize()` coalescing, and `logout` state cleanup.
- **Note:** Concurrent 401 refresh queueing in `axios.ts` is verified by code inspection; Vitest does not have a dedicated unit test for `axios.ts` 401 `failedQueue` replay.
