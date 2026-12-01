# Password Policy Validation Remediation (`FIND-AUDIT-02`) — Phase 18.4.2.2.2.2

## 1. Root Cause
`RegisterSerializer` and `ChangePasswordSerializer` in `AbrEnergy/apps/users/api/v1/serializers/auth.py` only enforced `min_length=8` and bypassed Django's `AUTH_PASSWORD_VALIDATORS` configured in `AbrEnergy/config/settings/base.py:123-127` (`MinimumLengthValidator`, `CommonPasswordValidator`, `NumericPasswordValidator`).

## 2. Remediation Implemented
- `AbrEnergy/apps/users/api/v1/serializers/auth.py`:
  - Removed manual `min_length=8` duplication from `RegisterSerializer.password` and `ChangePasswordSerializer.new_password`.
  - In `RegisterSerializer.validate`: constructs an unsaved `User` instance (`email`, `full_name`, `phone_number`) and calls `validate_password(attrs["password"], user=candidate_user)`.
  - In `ChangePasswordSerializer.validate_new_password`: calls `validate_password(value, user=self.context["request"].user)` before `ChangePasswordView.update` enters `transaction.atomic()`.
  - `ChangePasswordSerializer.validate_old_password` continues to verify `old_password` via `user.check_password(value)`.

## 3. Verification
- `test_register_enforces_django_password_validators` parametrized over `short1!`, `password`, `12345678` -> all rejected with `400`, no user created.
- `test_change_password_enforces_validators_without_rotating_version` parametrized over `short1!`, `password`, `12345678` -> all rejected with `400`, `user.token_version` stays `1`, old password preserved.
- `test_change_password_wrong_old_password_rejected_without_rotating_version` -> `400`, `user.token_version` stays `1`.
- `test_16_17_18_19_20_21_23_password_change_revokes_all_sessions_and_preserves_other_users` -> valid strong password succeeds, rotates `token_version`, blacklists all tokens, and leaves User B unaffected.
