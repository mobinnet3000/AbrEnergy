# Phase 18.4.2.2.2 — Pre-Implementation Findings

**Date:** 2026-11-25  
**Scope:** Authentication CSRF Hardening (`FIND-01`) & Complete Session Revocation (`FIND-02`)  
**Repository:** `E:\Ilia Jamali\prog\abar\AbrEnergy` (branch `master`)

---

## 1. Inspected Components & Existing Behavior

### 1.1 Backend Authentication Views (`AbrEnergy/apps/users/api/v1/views/auth.py`)
- **`csrf_token_view` (`GET /api/v1/auth/csrf/`):** Decorated with `@ensure_csrf_cookie` and `AllowAny`. Returns `{"csrfToken": get_token(request)}` (`200 OK`). Because `CSRF_COOKIE_HTTPONLY = True`, browser JavaScript cannot read `csrftoken` from `document.cookie` and instead reads it from this endpoint's JSON response and caches it in memory (`axios.ts`).
- **`CustomTokenObtainPairView` (`POST /api/v1/auth/login/`):** Inherits `TokenViewBase` (`authentication_classes = ()`). Calls `super().post(...)`, pops `access` and `refresh` from the response, sets `HttpOnly` cookies (`abarenergy_access_token`, `abarenergy_refresh_token`), calls `get_token(request)`, and returns `{"user": ...}`.
  - **Gap (`FIND-01`):** Does NOT call `enforce_csrf(request)`. Unauthenticated cross-site `POST` requests without `X-CSRFToken` are accepted.
  - **Gap (Session Fixation):** Does NOT clear or revoke any pre-existing `abarenergy_anon_session` cookie or Django `sessionid` on login.
- **`RegisterView` (`POST /api/v1/auth/register/`):** `generics.CreateAPIView` with `AllowAny` and default `CookieJWTAuthentication`. When unauthenticated, `CookieJWTAuthentication.authenticate()` returns `None` before reaching `enforce_csrf(request)`. Creates the user, calls `RefreshToken.for_user(user)` directly (bypassing `CustomTokenObtainPairSerializer.get_token`), sets `HttpOnly` auth cookies, calls `get_token(request)`, and returns `201` with `{"user": ...}`.
  - **Gap (`FIND-01`):** Does NOT call `enforce_csrf(request)`.
  - **Gap (Session Fixation):** Does NOT clear or revoke any pre-existing `abarenergy_anon_session` cookie or Django `sessionid` on registration.
- **`CookieTokenRefreshView` (`POST /api/v1/auth/refresh/`):** Calls `enforce_csrf(request)` first, rejects raw JSON `refresh` tokens (`400`), reads `abarenergy_refresh_token` cookie, rotates and blacklists via `TokenRefreshSerializer` (`ROTATE_REFRESH_TOKENS = True`, `BLACKLIST_AFTER_ROTATION = True`), and sets new `HttpOnly` cookies.
  - **Gap (Concurrency / Version Check):** Does not lock the `User` row or validate a user token version against concurrent password changes.
- **`LogoutView` (`POST /api/v1/auth/logout/`):** Calls `enforce_csrf(request)` first, rejects JSON `refresh` tokens (`400`), blacklists the refresh cookie if present, and clears `abarenergy_access_token` and `abarenergy_refresh_token` cookies.
- **`ChangePasswordView` (`PUT`/`PATCH /api/v1/auth/password-change/`):** `generics.UpdateAPIView` with `IsAuthenticated`. Validates `old_password` and `new_password` via `ChangePasswordSerializer`, calls `user.set_password(...)` and `user.save()`, and returns `200`.
  - **Gap (`FIND-02` — Refresh Tokens):** Does NOT blacklist `OutstandingToken` records for `user`.
  - **Gap (`FIND-02` — Access Tokens):** Does NOT invalidate previously issued access tokens (which remain valid for `ACCESS_TOKEN_LIFETIME = 15 minutes`).
  - **Gap (Cookies):** Does NOT clear `abarenergy_access_token` and `abarenergy_refresh_token` cookies.
  - **Gap (HTTP Method Mismatch):** `UpdateAPIView` only accepts `PUT`/`PATCH`, whereas frontend `authApi.changePassword` calls `POST /auth/password-change/`.
- **`password_reset_request` (`POST /api/v1/auth/password-reset/`):** Stub endpoint that validates `email` is non-empty, logs `password_reset_request`, and returns `200`. No password-reset confirmation view or token issuance exists (`PasswordResetConfirmSerializer` in `serializers/auth.py` is unused).

### 1.2 Authentication, CSRF & User Model
- **`CookieJWTAuthentication` (`AbrEnergy/apps/users/authentication.py`):** Rejects `Authorization: Bearer` headers (`401`), reads `abarenergy_access_token` cookie, validates JWT, enforces CSRF on unsafe methods (`POST`, `PUT`, `PATCH`, `DELETE`), and calls `self.get_user(validated_token)` (which already loads the `User` row from DB).
- **`User` model (`AbrEnergy/apps/users/models.py`):** Inherits `AbstractBaseUser, PermissionsMixin`. Has no `token_version` or password-change-version field.
- **`SIMPLE_JWT` (`AbrEnergy/config/settings/base.py`):** `ACCESS_TOKEN_LIFETIME = 15m`, `REFRESH_TOKEN_LIFETIME = 7d`, `ROTATE_REFRESH_TOKENS = True`, `BLACKLIST_AFTER_ROTATION = True`.
- **`CSRF` (`base.py`):** `CSRF_COOKIE_HTTPONLY = True`, `CSRF_COOKIE_SAMESITE = "Lax"`, `CSRF_COOKIE_SECURE = not DEBUG`.
- **`AnonymousSession` (`AbrEnergy/apps/calculator/session.py`):** `get_valid_anonymous_session()` returns `None` for authenticated users, and ownership checks strictly separate authenticated users from anonymous sessions. However, login/register do not revoke/clear any stale `abarenergy_anon_session` cookie.

### 1.3 Frontend Auth Flows (`abr-energy-frontend`)
- **`src/api/axios.ts`:** Uses `withCredentials: true`, fetches `/auth/csrf/` into `cachedCsrfToken`, attaches `X-CSRFToken` on all unsafe requests, and handles `401` refresh + redirect to `/${locale}/login`.
- **`src/stores/auth-store.ts`:** `setAuth()` sets `abarenergy_has_session = '1'` and calls `resetCsrfTokenCache()`. `logout()` clears `localStorage` and posts to `/auth/logout/`.
- **`src/api/index.ts`:** `authApi.changePassword` posts to `/auth/password-change/` (`POST`) and does not currently clear auth state on success.
- **`src/app/[locale]/(auth)/login/page.tsx`, `register/page.tsx`, `forgot-password/page.tsx`:** Submit via `axiosInstance` (which automatically attaches `X-CSRFToken`).

---

## 2. Proposed Minimal Changes

1. **Explicit CSRF on Login & Registration (`FIND-01`):**
   - Call `enforce_csrf(request)` at the start of `CustomTokenObtainPairView.post()` and `RegisterView.create()`, before credential validation, user creation, or cookie issuance.
2. **Session Fixation Hardening (`FIND-01`):**
   - On successful login and successful registration, revoke any valid `abarenergy_anon_session` server-side and clear the `abarenergy_anon_session` cookie (without silently merging anonymous records into the authenticated user). Also flush `request.session` if a `session_key` exists.
3. **Token Version & Complete Credential Revocation (`FIND-02`):**
   - Add `token_version = models.PositiveIntegerField(default=1)` to `User` (`0003_user_token_version.py` migration).
   - Include `"token_version": user.token_version` in `CustomTokenObtainPairSerializer.get_token(user)` and use `CustomTokenObtainPairSerializer.get_token(user)` in `RegisterView.create()` so all issued refresh/access tokens carry `token_version`.
   - Validate `token_version` in `CookieJWTAuthentication.authenticate()` (using the already-loaded `User` object — zero extra DB queries).
   - In `ChangePasswordView`: support `POST` in addition to `PUT`/`PATCH`; inside `transaction.atomic()` with `User.objects.select_for_update()`, update password, increment `token_version`, and blacklist all `OutstandingToken` records for `user` via a shared `revoke_all_user_tokens(user)` helper; clear `abarenergy_access_token` and `abarenergy_refresh_token` cookies on the response.
   - In `CookieTokenRefreshView.post()`: inside `transaction.atomic()` with `User.objects.select_for_update()`, validate `token_version` before `TokenRefreshSerializer` rotates/issues new tokens, preventing concurrent refresh/password-change race conditions.
4. **Frontend Password Change State Transition:**
   - Add `clearAuth()` to `useAuthStore` and invoke it in `authApi.changePassword` after a successful password change so the frontend transitions cleanly to `unauthenticated` without leaving stale session hints.
5. **Security & Browser E2E Tests:**
   - Add comprehensive HTTP-level tests in `AbrEnergy/apps/users/tests/test_phase18_4_2_2_2_auth_hardening.py` and isolated Playwright tests in `abr-energy-frontend/e2e/phase-18-4-2-2-2-security-e2e.spec.ts`.
