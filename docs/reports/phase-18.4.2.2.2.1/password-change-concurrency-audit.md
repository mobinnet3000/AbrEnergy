# Password Change & Concurrency Audit (Phase 18.4.2.2.2.1)

## 1. Line-by-Line Review of `ChangePasswordView` & `ChangePasswordSerializer`
- `AbrEnergy/apps/users/api/v1/views/auth.py:286-316`
- `AbrEnergy/apps/users/api/v1/serializers/auth.py:29-36`

### Checklist

| Requirement | Status | Evidence / File & Line | Notes |
| --- | --- | --- | --- |
| Current (`old_password`) verified before change | `PASS` | `serializers/auth.py:33-36` | `validate_old_password` calls `self.context["request"].user.check_password(value)`. |
| **New password validated against `AUTH_PASSWORD_VALIDATORS`** | **`FAIL`** | `serializers/auth.py:29-36`; `config/settings/base.py:123-127` | **Defect (Medium):** `ChangePasswordSerializer.new_password` only enforces `min_length=8` and never calls `django.contrib.auth.password_validation.validate_password(value, user)`. Common/numeric-only passwords (e.g. `"12345678"`, `"password"`) are accepted despite `MinimumLengthValidator`, `CommonPasswordValidator`, and `NumericPasswordValidator` being configured in `base.py`. (`RegisterSerializer` has the same omission.) |
| Password update + `token_version` increment atomic | `PASS` | `auth.py:300-305` | Wrapped in `with transaction.atomic():` with `User.objects.select_for_update().get(pk=request.user.pk)`. |
| All `OutstandingToken`s blacklisted | `PASS` | `auth.py:305`; `authentication.py:35-44` | `revoke_all_user_tokens(user)` iterates `OutstandingToken.objects.filter(user=user)` and calls `BlacklistedToken.objects.get_or_create(token=outstanding)`. |
| Old Access Tokens immediately rejected via `token_version` | `PASS` | `authentication.py:74-75` | `CookieJWTAuthentication` checks `is_token_version_valid(user, validated_token)` on every request. |
| Access and Refresh cookies cleared | `PASS` | `auth.py:98-106, 315` | `_clear_auth_cookies(response)` deletes both `abarenergy_access_token` (`path="/api/v1/"`) and `abarenergy_refresh_token` (`path="/api/v1/auth/"`). |
| Frontend transitions user state to `unauthenticated` | `PASS` | `abr-energy-frontend/src/api/index.ts:32-35`; `abr-energy-frontend/src/stores/auth-store.ts:51-59` | `authApi.changePassword` calls `useAuthStore.getState().clearAuth()`. |
| Subsequent requests with old Access/Refresh tokens rejected | `PASS` | `test_16_17_18_19_20_21_23` (`test_phase18_4_2_2_2_auth_hardening.py:307-321`) | Both old access and old refresh return 401. |
| Error/Rollback leaves no half-completed state | `PASS` | `auth.py:300-305` | `set_password`, `token_version` increment, `save()`, and `revoke_all_user_tokens(user)` are all inside the same `transaction.atomic()` block. |
| User A password change does not affect User B | `PASS` | `test_16_17_18_19_20_21_23` (`test_phase18_4_2_2_2_auth_hardening.py:323-328`) | `revoke_all_user_tokens(user)` filters `user=user`; `token_version` is per-user. |

## 2. Concurrency & Race Condition Analysis (`ChangePasswordView` vs `CookieTokenRefreshView`)
- **Database Engine Verification:** `AbrEnergy/pytest.ini` sets `DJANGO_SETTINGS_MODULE = config.settings.test`. `AbrEnergy/config/settings/test.py:6-15` configures `django.db.backends.postgresql` (`NAME: abrenv_test`, `HOST: localhost`, `PORT: 5432`). Thus `select_for_update()` and `ThreadPoolExecutor` in `test_22_concurrent_refresh_and_password_change_cannot_survive` (`test_phase18_4_2_2_2_auth_hardening.py:350-417`) executed against **PostgreSQL**, not SQLite.
- **Locking Behavior:**
  - `ChangePasswordView.update` (`auth.py:300-305`) acquires `User.objects.select_for_update().get(pk=request.user.pk)` inside `transaction.atomic()`, increments `token_version`, saves, and blacklists all `OutstandingToken`s for `user`.
  - `CookieTokenRefreshView.post` (`auth.py:232-243`) acquires `User.objects.select_for_update().filter(pk=user_id, is_active=True).first()` inside `transaction.atomic()`, checks `is_token_version_valid(user, unverified_refresh)`, and only then runs `TokenRefreshSerializer.is_valid()` (which blacklists the old refresh token and creates a new `OutstandingToken`).
  - **Outcome A (Refresh acquires lock first):** Refresh issues a new pair with `token_version=1` and commits; `ChangePasswordView` then acquires the lock, increments `token_version` to `2`, and `revoke_all_user_tokens(user)` blacklists the newly created `OutstandingToken`. The raced access token has `token_version=1 != 2` (401), and the raced refresh token is both blacklisted and `token_version=1 != 2` (401).
  - **Outcome B (Password change acquires lock first):** `ChangePasswordView` increments `token_version` to `2` and commits; `CookieTokenRefreshView` then acquires the lock, sees `is_token_version_valid == False`, and raises `InvalidToken` (401).
  - **Status:** `PASS`
