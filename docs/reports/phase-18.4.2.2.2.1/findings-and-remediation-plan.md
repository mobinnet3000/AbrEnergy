# Findings & Remediation Plan (Phase 18.4.2.2.2.1)

No code, configuration, or tests were modified during this read-only audit. Remediation awaits project owner approval.

## Summary of Findings

| ID | Title | Severity | Status | File & Line |
| --- | --- | --- | --- | --- |
| `FIND-AUDIT-01` | CSRF token is not rotated on Login or Register | **Medium** | `FAIL` | `AbrEnergy/apps/users/api/v1/views/auth.py:172, 189` |
| `FIND-AUDIT-02` | `ChangePasswordSerializer` and `RegisterSerializer` bypass Django `AUTH_PASSWORD_VALIDATORS` | **Medium** | `FAIL` | `AbrEnergy/apps/users/api/v1/serializers/auth.py:16-36` |
| `FIND-AUDIT-03` | Password Reset backend is a stub while frontend `/forgot-password` reports success | **Low** | `NOT IMPLEMENTED` | `AbrEnergy/apps/users/api/v1/views/auth.py:458-470`; `abr-energy-frontend/src/app/[locale]/(auth)/forgot-password/page.tsx:32-34` |
| `FIND-AUDIT-04` | Playwright E2E coverage & screenshot gaps (User B isolation, direct `fetch` for password change, login screenshot timing) | **Low** | `FAIL` (Test Gap) | `abr-energy-frontend/e2e/phase-18-4-2-2-2-security-e2e.spec.ts:89-90, 121-135` |

---

## Detailed Findings

### `FIND-AUDIT-01` — CSRF Token Not Rotated on Login or Register (`FAIL`, Medium)
- **Location:** `AbrEnergy/apps/users/api/v1/views/auth.py:172` (`RegisterView.create`), `AbrEnergy/apps/users/api/v1/views/auth.py:189` (`CustomTokenObtainPairView.post`).
- **Reproduction:**
  1. `GET /api/v1/auth/csrf/` -> receive `csrftoken` cookie `C1`.
  2. `POST /api/v1/auth/login/` (or `/register/`) with `X-CSRFToken` derived from `C1`.
  3. `enforce_csrf(request)` populates `request.META["CSRF_COOKIE"]` with `C1`'s secret.
  4. The view calls `get_token(request)` instead of `rotate_token(request)`. Per Django 5.2.16 `django.middleware.csrf.get_token`, when `"CSRF_COOKIE" in request.META`, it reuses the same secret and does not rotate it.
- **Security Impact:** Pre-authentication CSRF token persists into the authenticated session, weakening defense-in-depth against pre-auth CSRF fixation.
- **Recommended Fix:** Replace `get_token(request)` with `django.middleware.csrf.rotate_token(request)` in both `RegisterView.create` and `CustomTokenObtainPairView.post`, and add an assertion in `test_phase18_4_2_2_2_auth_hardening.py` and `phase-18-4-2-2-2-security-e2e.spec.ts` verifying that `csrftoken` cookie rotates on login and registration.

### `FIND-AUDIT-02` — Password Policy Validators Bypassed on Password Change & Register (`FAIL`, Medium)
- **Location:** `AbrEnergy/apps/users/api/v1/serializers/auth.py:16-26` (`RegisterSerializer`), `AbrEnergy/apps/users/api/v1/serializers/auth.py:29-36` (`ChangePasswordSerializer`).
- **Reproduction:**
  1. Authenticated user sends `POST /api/v1/auth/password-change/` with `{"old_password": "...", "new_password": "password"}` or `"12345678"`.
  2. `ChangePasswordSerializer` only checks `min_length=8` and never calls `django.contrib.auth.password_validation.validate_password`.
  3. Weak/common/numeric-only passwords are accepted even though `AUTH_PASSWORD_VALIDATORS` (`MinimumLengthValidator`, `CommonPasswordValidator`, `NumericPasswordValidator`) is configured in `AbrEnergy/config/settings/base.py:123-127`.
- **Security Impact:** Users can set trivially guessable passwords, bypassing the configured password policy.
- **Recommended Fix:** Call `django.contrib.auth.password_validation.validate_password(value, user)` in `ChangePasswordSerializer.validate_new_password` and `RegisterSerializer.validate_password`, and add negative tests for common/numeric passwords.

### `FIND-AUDIT-03` — Password Reset Stub Exposed in Frontend (`NOT IMPLEMENTED`, Low)
- **Location:** `AbrEnergy/apps/users/api/v1/views/auth.py:458-470`; `abr-energy-frontend/src/app/[locale]/(auth)/login/page.tsx:91-96`; `abr-energy-frontend/src/app/[locale]/(auth)/forgot-password/page.tsx:32-34`.
- **Security Impact:** No unauthorized password reset is possible (backend is a no-op stub), but users clicking "Forgot Password" are falsely told a reset link was sent.
- **Recommended Fix:** Either implement signed single-use time-limited password reset tokens with email delivery and `token_version` increment on confirm, or disable/mark the `/forgot-password` UI as unavailable until implemented.

### `FIND-AUDIT-04` — Playwright E2E Coverage & Screenshot Gaps (`FAIL`, Low)
- **Location:** `abr-energy-frontend/e2e/phase-18-4-2-2-2-security-e2e.spec.ts:89-90, 121-135`.
- **Details:**
  1. Scenario 12 (User B remains unaffected when User A changes password) is not tested in Playwright E2E.
  2. Password change in E2E uses raw `fetch()` inside `page.evaluate()`, bypassing `authApi.changePassword()` and `useAuthStore.clearAuth()`.
  3. `e2e-login-dashboard.png` was captured while still on `/fa/login` before client-side navigation to `/fa/dashboard` completed.
- **Recommended Fix:** Wait for `await expect(page).toHaveURL(/\/fa\/dashboard/)` before capturing `e2e-login-dashboard.png`, and add a second user context (`userBCtx`) in Playwright to assert User B stays authenticated after User A changes password.
