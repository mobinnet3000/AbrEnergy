# Password Reset UX & Stub Remediation (`FIND-AUDIT-03`) — Phase 18.4.2.2.2.2

## 1. Root Cause
`password_reset_request` (`AbrEnergy/apps/users/api/v1/views/auth.py:462-470`) was a no-op stub returning `200 OK` (`"If account exists, reset link sent"`), while `login/page.tsx` linked to `/forgot-password` and `forgot-password/page.tsx` displayed a fake `"forgot_sent"` confirmation.

## 2. Remediation Implemented
- **Backend (`AbrEnergy/apps/users/api/v1/views/auth.py:460-476`):** `password_reset_request` now returns `501 Not Implemented` (`{"detail": "Password reset is not implemented and is currently unavailable.", "code": "not_implemented"}`) and never modifies any user, password, or `token_version`.
- **Frontend (`abr-energy-frontend/src/app/[locale]/(auth)/login/page.tsx:89-97`):** Replaced the active `<Link href="/forgot-password">` with a disabled/muted unavailable indicator (`aria-disabled="true"`).
- **Frontend (`abr-energy-frontend/src/app/[locale]/(auth)/forgot-password/page.tsx`):** Removed the email submission form and fake `"forgot_sent"` success state; replaced with an explicit `[data-testid="password-reset-unavailable"]` notice and a link back to `/login`.
- **Locales (`fa.json`, `en.json`, `ar.json`):** Updated `auth.forgot_*` keys to clearly communicate unavailability without misleading claims.

## 3. Future Design Notes (Out of Scope for This Phase)
Full password reset was intentionally **not** implemented in this phase. A dedicated future phase should implement: single-use time-limited cryptographic tokens stored hashed, rate-limiting, anti-enumeration responses, verified email/SMS delivery, `AUTH_PASSWORD_VALIDATORS` on confirm, and atomic `token_version` increment + `revoke_all_user_tokens()`.
