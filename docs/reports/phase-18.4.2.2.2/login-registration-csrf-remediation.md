# Phase 18.4.2.2.2 — Login & Registration CSRF Remediation (`FIND-01`)

## 1. Root Cause
Prior to Phase 18.4.2.2.2:
- `CustomTokenObtainPairView` (`POST /api/v1/auth/login/`) inherited `TokenViewBase` (`authentication_classes = ()`) and did not invoke `enforce_csrf(request)`.
- `RegisterView` (`POST /api/v1/auth/register/`) used `CookieJWTAuthentication`, which returns `None` when no `abarenergy_access_token` cookie is present, bypassing `enforce_csrf(request)` for unauthenticated callers.

## 2. Implemented Remediation
1. **Explicit CSRF Check on Login (`AbrEnergy/apps/users/api/v1/views/auth.py`):**
   - `CustomTokenObtainPairView.post()` now calls `enforce_csrf(request)` as its first operation before `super().post(request, *args, **kwargs)`.
   - Requests missing `X-CSRFToken`, missing `csrftoken` cookie, or with mismatched/invalid tokens fail immediately with `403 Forbidden`. No credential verification occurs, no `abarenergy_access_token` or `abarenergy_refresh_token` cookies are issued, and no session state is modified.
2. **Explicit CSRF Check on Registration (`AbrEnergy/apps/users/api/v1/views/auth.py`):**
   - `RegisterView.create()` now calls `enforce_csrf(request)` as its first operation before serializer validation or user creation.
   - Failed CSRF checks return `403 Forbidden`, create zero `User` records, and issue zero cookies.
3. **CSRF Bootstrap Resilience (`csrf_token_view`):**
   - `GET /api/v1/auth/csrf/` is decorated with `@authentication_classes([])` and `@permission_classes([permissions.AllowAny])` alongside `@ensure_csrf_cookie`.
   - This guarantees that even if a browser holds an expired or revoked `abarenergy_access_token` cookie (which shares `path=/api/v1/`), it can still obtain a valid CSRF token (`200 OK`) to perform `/auth/login/` or `/auth/refresh/`.
4. **Cookie & Response Contract Preserved:**
   - `CSRF_COOKIE_HTTPONLY = True`, `CSRF_COOKIE_SAMESITE = "Lax"`, `CSRF_COOKIE_SECURE = not DEBUG`.
   - `abarenergy_access_token` and `abarenergy_refresh_token` remain `HttpOnly`, `SameSite=Lax`, `Secure = not DEBUG`.
   - Raw JWTs are never returned in JSON responses.
