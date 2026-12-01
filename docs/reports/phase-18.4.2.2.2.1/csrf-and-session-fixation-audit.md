# CSRF & Session Fixation Audit (Phase 18.4.2.2.2.1)

## 1. Scope & Files Inspected
- `AbrEnergy/apps/users/api/v1/views/auth.py` (`CustomTokenObtainPairView`, `RegisterView`, `csrf_token_view`, `_cleanup_pre_auth_sessions`)
- `AbrEnergy/apps/users/authentication.py` (`CookieJWTAuthentication`, `enforce_csrf`)
- `AbrEnergy/config/settings/base.py` (`MIDDLEWARE`, `CORS_*`, `CSRF_*`, `SESSION_*`, `AUTH_COOKIE_DOMAIN`)
- `AbrEnergy/config/settings/production.py` (`DEBUG = False`, `CSRF_COOKIE_SECURE`, `SESSION_COOKIE_SECURE`)
- `AbrEnergy/apps/calculator/session.py` (`get_valid_anonymous_session`, `revoke_anonymous_session`, `clear_anonymous_session_cookie`)
- `AbrEnergy/apps/calculator/api/v1/views/energy_card.py` (`gamification_progress`, `create_energy_card`)
- `abr-energy-frontend/src/api/axios.ts` & `abr-energy-frontend/src/stores/auth-store.ts`

## 2. Middleware & Execution Order Analysis
- `AbrEnergy/config/settings/base.py:61-71`: `CsrfViewMiddleware` is registered in `MIDDLEWARE` (line 66) after `SessionMiddleware` (line 64) and `CommonMiddleware` (line 65).
- DRF `APIView.as_view()` wraps class-based views with `csrf_exempt`, which causes `CsrfViewMiddleware.process_view` to skip automatic CSRF validation while `CsrfViewMiddleware.process_request` still runs and `CsrfViewMiddleware.process_response` still handles `Set-Cookie: csrftoken` when `CSRF_COOKIE_NEEDS_UPDATE` is set.
- `enforce_csrf(request)` (`AbrEnergy/apps/users/authentication.py:13-19`) instantiates `CSRFCheck(lambda req: None)`, runs `check.process_request(request)` and `check.process_view(request, None, (), {})`, and raises `PermissionDenied` (HTTP 403) if validation fails.
- Note: `APIClient()` in Django/DRF tests sets `request._dont_enforce_csrf_checks = True` unless `APIClient(enforce_csrf_checks=True)` is passed. In real WSGI/ASGI HTTP traffic, `enforce_csrf` enforces Origin/Referer, `CSRF_TRUSTED_ORIGINS`, and double-submit `csrftoken` cookie vs `X-CSRFToken` header.

## 3. Control-by-Control Findings

| Control | Status | Evidence / File & Line | Notes |
| --- | --- | --- | --- |
| Login without valid CSRF returns 403 | `PASS` | `auth.py:181-182`; `test_01_07_09` (`test_phase18_4_2_2_2_auth_hardening.py:39-50`); Playwright `loginNoCsrf` (`e2e-sanitized-evidence.json`) | `enforce_csrf(request)` runs before `super().post(...)`. |
| Register without valid CSRF returns 403 | `PASS` | `auth.py:149-150`; `test_04_08_09` (`test_phase18_4_2_2_2_auth_hardening.py:88-103`); Playwright `regNoCsrf` | `enforce_csrf(request)` runs before `serializer.is_valid(...)` and `User.objects.create_user(...)`. |
| Invalid/mismatched CSRF token rejected | `PASS` | `test_02_07_09` & `test_05_08_09` (`test_phase18_4_2_2_2_auth_hardening.py:52-65, 105-122`) | Both return 403. |
| Rejected Login issues no auth cookies | `PASS` | `test_01_07_09`, `test_02_07_09`, Playwright `loginNoCsrfCookies` (`phase-18-4-2-2-2-security-e2e.spec.ts:71-73`) | No `abarenergy_access_token` or `abarenergy_refresh_token` set. |
| Rejected Register creates no user & issues no auth cookies | `PASS` | `test_04_08_09`, `test_05_08_09` | `User.objects.filter(...).exists()` is False. |
| **CSRF token rotation on Login and Register** | **`FAIL`** | `auth.py:172` (`RegisterView.create`), `auth.py:189` (`CustomTokenObtainPairView.post`) | **Defect (Medium):** Calls `django.middleware.csrf.get_token(request)` instead of `django.middleware.csrf.rotate_token(request)`. In Django 5.2.16, `get_token(request)` does NOT rotate `request.META["CSRF_COOKIE"]` when it is already set (which is always true after `enforce_csrf` passes); it only sets `CSRF_COOKIE_NEEDS_UPDATE = True` and reuses the same underlying CSRF secret. |
| CSRF token usable for subsequent requests | `PASS` | `phase-18-4-2-2-2-security-e2e.spec.ts:57-62, 121-135`; `axios.ts:14-54` | `auth-store.ts` calls `resetCsrfTokenCache()` on `setAuth`/`clearAuth`/`logout`, forcing `axios.ts` to re-fetch `/auth/csrf/`. |
| CSRF fetch works with expired/revoked access token without accepting invalid auth | `PASS` | `auth.py:135-141` (`@authentication_classes([])`, `@permission_classes([AllowAny])`, `@ensure_csrf_cookie`); `phase-18-4-2-2-2-security-e2e.spec.ts:145` | `CookieJWTAuthentication` is bypassed on `csrf_token_view` only; protected endpoints still reject expired/revoked tokens with 401. |
| Production Origin, Referer, Trusted Origins, Cookie settings | `PASS` | `base.py:212-246`; `production.py:3, 14-16` | `DEBUG=False`, `CSRF_COOKIE_SECURE=True`, `CSRF_COOKIE_HTTPONLY=True`, `CSRF_COOKIE_SAMESITE="Lax"`, `SESSION_COOKIE_SECURE=True`, `CORS_ALLOW_CREDENTIALS=True`, `CORS_ALLOWED_ORIGINS` and `CSRF_TRUSTED_ORIGINS` env-driven. |

## 4. Session Fixation & Anonymous Session Audit

| Control | Status | Evidence / File & Line | Notes |
| --- | --- | --- | --- |
| Login & Register revoke previous `AnonymousSession` server-side | `PASS` | `auth.py:109-128, 171, 188`; `session.py:104-111` | `_cleanup_pre_auth_sessions` revokes `AnonymousSession` (`is_revoked=True`, `revoked_at=now`). |
| Anonymous cookie cleared on Login & Register | `PASS` | `session.py:77-86, 111`; `test_11_12_13_15` & `test_14_15` | `clear_anonymous_session_cookie` deletes `abarenergy_anon_session` with matching `path="/api/v1/"` and `samesite="Lax"`. |
| Django session flushed if present | `PASS` | `auth.py:130-131` | `if getattr(request, "session", None) is not None and request.session.session_key: request.session.flush()`. |
| CSRF token rotated on state transition | `FAIL` | `auth.py:172, 189` | See CSRF rotation defect above (`get_token` instead of `rotate_token`). |
| No unintended merge of anonymous records into new account | `PASS` | `auth.py:109-128`; `session.py:126-127, 199-218`; `test_11_12_13_15`, `test_14_15` | `anon_hist.user` remains `None`. |
| Concurrent/repeated request cannot re-validate revoked `AnonymousSession` | `PASS` | `session.py:155-162` | `get_valid_anonymous_session` filters `is_revoked=False, expires_at__gt=timezone.now()`, and no endpoint un-revokes a session. |
| Revoked anonymous session unusable for History, Energy Card, or Gamification | `PASS` | `calculator.py:167, 257`; `energy_card.py:68, 83, 145, 387-392`; `session.py:193-218` | All ownership checks and `gamification_progress` call `get_valid_anonymous_session` / `get_valid_session_id` / `check_*_ownership`. |
