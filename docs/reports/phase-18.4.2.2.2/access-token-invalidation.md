# Phase 18.4.2.2.2 — Access Token Invalidation Architecture

## 1. Selected Mechanism: User `token_version` Claim
- **Model Field:** Added `token_version = models.PositiveIntegerField(_("token version"), default=1)` to `apps.users.models.User` (`AbrEnergy/apps/users/migrations/0003_user_token_version.py`).
- **Token Issuance:**
  - `CustomTokenObtainPairSerializer.get_token(cls, user)` embeds `token["token_version"] = getattr(user, "token_version", 1)` into the `RefreshToken` (and `simplejwt` copies custom claims to `refresh.access_token` and rotated tokens).
  - `RegisterView.create()` now uses `CustomTokenObtainPairSerializer.get_token(user)` instead of `RefreshToken.for_user(user)` so registration and login share the exact same token-issuance contract.
- **Token Validation (`CookieJWTAuthentication.authenticate()`):**
  - `CookieJWTAuthentication` already calls `self.get_user(validated_token)` on every authenticated request (loading the `User` row by `user_id`).
  - `is_token_version_valid(user, validated_token)` compares `validated_token.get("token_version")` against `user.token_version` in memory — **zero additional database queries** and **zero cache-staleness risk**.
  - Failure mode is fail-closed: if `token_version != user.token_version` (or if a legacy token lacks `token_version` after `user.token_version > 1`), `CookieJWTAuthentication` raises `AuthenticationFailed("Token has been revoked.")` (`401 Unauthorized`).

## 2. Production & Operational Notes
- **Access Token Lifetime:** `15 minutes` (`SIMPLE_JWT["ACCESS_TOKEN_LIFETIME"]`).
- **Refresh Token Lifetime:** `7 days` (`SIMPLE_JWT["REFRESH_TOKEN_LIFETIME"]`), `ROTATE_REFRESH_TOKENS = True`, `BLACKLIST_AFTER_ROTATION = True`.
- **Deployment Migration:** Run `python manage.py migrate users` during deployment to add `users_user.token_version` (default `1`, non-null, safe additive `ALTER TABLE` in PostgreSQL).
- **No Cache Dependency:** Because validation uses the `User` row already fetched by `JWTAuthentication.get_user()`, Redis/cache outages or stale cache entries cannot restore revoked access tokens.
