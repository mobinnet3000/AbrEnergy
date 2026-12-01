# Password Reset Audit (Phase 18.4.2.2.2.1)

## 1. Backend Inspection
- **URL:** `AbrEnergy/apps/users/api/v1/urls/auth_urls.py:13` -> `path("password-reset/", auth.password_reset_request, name="password-reset")`
- **View:** `AbrEnergy/apps/users/api/v1/views/auth.py:458-470`:
  - Validates that `email` is non-empty (returns 400 if missing).
  - Logs an `ActivityLog` entry with `user=None`, `action="password_reset_request"`, `object_id="redacted"`, `changes={"requested": True}`.
  - Returns `{"detail": "If account exists, reset link sent"}` with HTTP 200.
  - Does **NOT** look up any user, does **NOT** generate any reset token, does **NOT** send any email, and does **NOT** modify `password` or `token_version`.
- **Serializers:** `PasswordResetRequestSerializer` and `PasswordResetConfirmSerializer` exist in `AbrEnergy/apps/users/api/v1/serializers/auth.py:39-45`, but there is no confirm endpoint wired in `auth_urls.py`.
- **Other Unauthenticated Password-Modification Paths:** None found in `AbrEnergy/apps/users/` or `AbrEnergy/config/api_v1.py`.

## 2. Frontend Exposure Inspection
- `abr-energy-frontend/src/app/[locale]/(auth)/login/page.tsx:91-96` renders a `<Link href="/forgot-password">` (`t('auth.forgot_title')`).
- `abr-energy-frontend/src/app/[locale]/(auth)/forgot-password/page.tsx:32-34` submits `POST /auth/password-reset/` and displays `toast.success(t('auth.forgot_sent'))` and a confirmation box even though the backend endpoint is a stub that sends no email.

## 3. Audit Determination
- **Backend Security of Password Reset:** `NOT IMPLEMENTED` (explicit stub; cannot alter passwords or `token_version` without owner verification).
- **Frontend UX / Misleading Flow:** `DEFERRED` / Low-severity UX issue — `/forgot-password` is reachable from `/login` and reports success to users despite the backend stub not sending reset emails.
