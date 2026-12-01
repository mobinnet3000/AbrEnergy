# Phase 18.4.2.2.2 — Password Reset & Recovery Audit

## 1. Inspected Endpoints & Files
- `AbrEnergy/apps/users/api/v1/urls/auth_urls.py`: `path("password-reset/", auth.password_reset_request, name="password-reset")`
- `AbrEnergy/apps/users/api/v1/views/auth.py` (`password_reset_request` L395-407)
- `AbrEnergy/apps/users/api/v1/serializers/auth.py` (`PasswordResetRequestSerializer`, `PasswordResetConfirmSerializer` — unused)
- `abr-energy-frontend/src/app/[locale]/(auth)/forgot-password/page.tsx`

## 2. Findings
- `POST /api/v1/auth/password-reset/` is currently a **non-mutating stub**: it checks that `email` is provided, logs `password_reset_request` in `ActivityLog` (with `object_id="redacted"`), and returns `{"detail": "If account exists, reset link sent"}` (`200 OK`).
- **No password reset token generation, email delivery, or password-reset confirmation endpoint exists** in the codebase.
- Verified via `test_password_reset_stub_does_not_alter_password_or_version` that calling `/api/v1/auth/password-reset/` does not modify the user's password or `token_version`.
- Per Phase 18.4.2.2.2 scope ("If no password reset flow exists, document that fact. Do not invent an unrelated password recovery system in this phase"), no new password recovery system was added. When a future phase implements password-reset confirmation, it must use the same atomic `token_version` increment + `revoke_all_user_tokens(user)` policy.
