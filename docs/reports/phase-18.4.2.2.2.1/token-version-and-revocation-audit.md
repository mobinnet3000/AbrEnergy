# Token Version & Revocation Audit (Phase 18.4.2.2.2.1)

## 1. All Token Issuance Paths in Backend

| # | Path / View / Helper | File & Line | Access Token Issuance | Refresh Token Issuance | `token_version` Present? |
| --- | --- | --- | --- | --- | --- |
| 1 | `CustomTokenObtainPairView.post` -> `CustomTokenObtainPairSerializer.get_token` | `AbrEnergy/apps/users/api/v1/views/auth.py:176-197`; `AbrEnergy/apps/users/api/v1/serializers/auth.py:5-13` | Derived from `refresh.access_token` | `CustomTokenObtainPairSerializer.get_token(user)` | Yes (`token["token_version"] = getattr(user, "token_version", 1)`) in both refresh and access. |
| 2 | `RegisterView.create` -> `CustomTokenObtainPairSerializer.get_token` | `AbrEnergy/apps/users/api/v1/views/auth.py:144-173` (line 161) | `str(refresh.access_token)` | `str(refresh)` from `CustomTokenObtainPairSerializer.get_token(user)` | Yes, in both refresh and access. |
| 3 | `CookieTokenRefreshView.post` -> `TokenRefreshSerializer.validate` | `AbrEnergy/apps/users/api/v1/views/auth.py:200-250` | `str(refresh.access_token)` (inherits refresh payload claims) | `str(refresh)` with new `jti`, `exp`, `iat` (`ROTATE_REFRESH_TOKENS=True`) | Yes if incoming refresh had `token_version`. (Legacy refresh without `token_version` produces claim-less tokens while `user.token_version == 1`.) |

### Other References Checked
- `AbrEnergy/config/settings/base.py:197`: `"TOKEN_OBTAIN_SERIALIZER": "apps.users.api.v1.serializers.auth.CustomTokenObtainPairSerializer"`.
- Removed legacy endpoints (`/api/v1/auth/token/`, `/api/v1/auth/token/refresh/`, `/api/v1/token/`): verified 404 in `AbrEnergy/config/api_v1.py`, `AbrEnergy/apps/users/api/v1/urls/auth_urls.py`, and `test_04_and_05_removed_token_endpoints_and_no_alternate_issuance`.
- Direct `RefreshToken.for_user()` / `AccessToken.for_user()` calls: found ONLY in test files (`test_auth_phase1.py`, `test_phase18_4_security_auth_audit.py`, `test_phase18_4_2_2_auth_security.py`) and legacy E2E helper `abr-energy-frontend/e2e/auth-token.ts:5` — NOT in any production runtime code.

## 2. Authentication Classes Across Backend
- `AbrEnergy/config/settings/base.py:145-147`: `"DEFAULT_AUTHENTICATION_CLASSES": ("apps.users.authentication.CookieJWTAuthentication",)`.
- Repository-wide search for `authentication_classes`: the ONLY override is `@authentication_classes([])` on `csrf_token_view` (`AbrEnergy/apps/users/api/v1/views/auth.py:136`), which is an unauthenticated `AllowAny` endpoint returning only the CSRF token.
- `CookieJWTAuthentication.authenticate` (`AbrEnergy/apps/users/authentication.py:59-76`):
  - Rejects `Authorization: Bearer` headers (`AuthenticationFailed`).
  - Reads `abarenergy_access_token` cookie.
  - Enforces CSRF on unsafe methods (`not in ("GET", "HEAD", "OPTIONS", "TRACE")`).
  - Resolves `user` and validates `is_token_version_valid(user, validated_token)` (lines 74-75), raising `AuthenticationFailed("Token has been revoked.")` (HTTP 401) on mismatch.

## 3. Token Version Policy & Behavior Verification

| Requirement | Status | Evidence / File & Line | Notes |
| --- | --- | --- | --- |
| Valid token with current version accepted | `PASS` | `authentication.py:28-32, 74-76`; `test_16_...` (`test_phase18_4_2_2_2_auth_hardening.py:331-332`) | `token_version == current_version` returns `True`. |
| Incrementing `token_version` immediately rejects old Access Tokens with 401 | `PASS` | `authentication.py:74-75`; `test_16_...` lines 307-311; `e2e-sanitized-evidence.json` (`stolenAccessAfterPwChangeStatus: 401`) | Checked on every request via `CookieJWTAuthentication.authenticate`. |
| Old Refresh Tokens unusable after `token_version` increment | `PASS` | `auth.py:232-235, 305`; `test_16_...` lines 313-321; `e2e-sanitized-evidence.json` (`stolenRefreshAfterPwChangeStatus: 401`) | Both `revoke_all_user_tokens` (blacklist) and `is_token_version_valid` (version check) reject old refresh tokens. |
| Tokens lacking `token_version` claim handled per explicit policy | `PASS` | `authentication.py:22-32` | Accepted ONLY when `user.token_version == 1`; rejected as soon as `token_version` is rotated (`>= 2`). |
| Tokens issued after re-authentication carry new `token_version` | `PASS` | `serializers/auth.py:12`; `test_16_...` lines 330-332 | `CustomTokenObtainPairSerializer.get_token` reads `getattr(user, "token_version", 1)`. |
| No issuance path can re-introduce an old `token_version` | `PASS` | `auth.py:232-243`; `TokenRefreshSerializer.validate` | `CookieTokenRefreshView` locks `User` with `select_for_update()` and rejects mismatched `token_version` before rotating. |
