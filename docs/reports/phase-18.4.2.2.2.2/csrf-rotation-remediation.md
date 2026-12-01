# CSRF Rotation Remediation (`FIND-AUDIT-01`) — Phase 18.4.2.2.2.2

## 1. Root Cause
In `AbrEnergy/apps/users/api/v1/views/auth.py`, `RegisterView.create` (line 172) and `CustomTokenObtainPairView.post` (line 189) called `django.middleware.csrf.get_token(request)` after `enforce_csrf(request)`. In Django 5.2.16, once `request.META["CSRF_COOKIE"]` is populated, `get_token(request)` reuses the existing CSRF secret and does not rotate it.

## 2. Remediation Implemented
- Imported `rotate_token` from `django.middleware.csrf` in `AbrEnergy/apps/users/api/v1/views/auth.py:3`.
- In `RegisterView.create` (`auth.py:172-173`) and `CustomTokenObtainPairView.post` (`auth.py:189-190`), called `rotate_token(request)` followed by `get_token(request)` **only after** `enforce_csrf(request)` and credential/user validation succeed.
- Failed login/register attempts raise before reaching `rotate_token(request)` and never issue auth cookies or rotate the secret.

## 3. Verification
- **Backend (`test_phase18_4_2_2_2_auth_hardening.py`):**
  - `test_03_10_login_with_valid_csrf_succeeds_without_raw_jwts`: Asserts `post_secret != pre_secret` on `client.cookies["csrftoken"].value`, confirms pre-login CSRF token is rejected with `403` on `/auth/logout/`, and confirms post-login CSRF token succeeds with `200`, and `/auth/csrf/` remains accessible after logout.
  - `test_failed_login_does_not_issue_cookies_or_rotate_csrf_secret`: Asserts `401`, no auth cookies, and unchanged `csrftoken` secret.
  - `test_06_10_registration_with_valid_csrf_succeeds_without_raw_jwts`: Asserts `post_secret != pre_secret`, old CSRF rejected with `403`, new CSRF succeeds with `200`.
- **Playwright (`phase-18-4-2-2-2-security-e2e.spec.ts`):**
  - `registerCsrfSecretRotated: true`, `registerOldCsrfRejectedStatus: 403`, `loginCsrfSecretRotated: true` in `evidence/e2e-sanitized-evidence.json`.
