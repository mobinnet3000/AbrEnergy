# Phase 18.4.2.2.2 — Password Change Revocation (`FIND-02`)

## 1. Refresh Token Revocation & Atomic Password Update
In `ChangePasswordView` (`AbrEnergy/apps/users/api/v1/views/auth.py`):
- Supports `POST` (used by `abr-energy-frontend/src/api/index.ts::authApi.changePassword`) as well as `PUT` and `PATCH`.
- Inside `with transaction.atomic():`:
  1. Acquires a row-level lock on the user: `User.objects.select_for_update().get(pk=request.user.pk)`.
  2. Updates the password hash via `user.set_password(...)`.
  3. Increments `user.token_version` (`user.token_version + 1`).
  4. Saves `["password", "token_version", "updated_at"]`.
  5. Calls `revoke_all_user_tokens(user)` (`AbrEnergy/apps/users/authentication.py`), which blacklists every `OutstandingToken` belonging to `user` in `BlacklistedToken` without affecting other users.
- Records an `ActivityLog` entry (`action="password_change"`, no PII/secrets).
- Clears `abarenergy_access_token` and `abarenergy_refresh_token` cookies via `_clear_auth_cookies(response)` while preserving CSRF bootstrap capability.

## 2. Concurrency Safety (`ChangePasswordView` vs `CookieTokenRefreshView`)
In `CookieTokenRefreshView.post()`:
- Validates `enforce_csrf(request)` and rejects JSON-body refresh tokens (`400`).
- Inside `with transaction.atomic():`, acquires `User.objects.select_for_update().filter(pk=user_id, is_active=True).first()`.
- Verifies `is_token_version_valid(user, unverified_refresh)` **under the row lock** before `TokenRefreshSerializer` rotates and issues new tokens.
- **Outcome under concurrent execution:**
  - If `ChangePasswordView` acquires the lock first: `token_version` increments and all `OutstandingToken`s are blacklisted; `CookieTokenRefreshView` sees the version mismatch/blacklist and rejects with `401 Unauthorized`.
  - If `CookieTokenRefreshView` acquires the lock first: it rotates and issues a new token pair with the old `token_version`; `ChangePasswordView` then acquires the lock, increments `token_version`, and blacklists **all** `OutstandingToken`s for `user` (including the newly rotated one). Both the raced access token and raced refresh token fail immediately with `401 Unauthorized`.

## 3. Frontend Unauthenticated Transition
- `useAuthStore` (`abr-energy-frontend/src/stores/auth-store.ts`) exposes `clearAuth()`, which clears `abarenergy_has_session`, `access_token`, `refresh_token` from `localStorage`, resets `cachedCsrfToken`, and sets `status: 'unauthenticated'`, `isAuthenticated: false`, `user: null`.
- `authApi.changePassword` (`abr-energy-frontend/src/api/index.ts`) calls `useAuthStore.getState().clearAuth()` upon `200 OK`.
