# Phase 18.4.1 — Account Deletion & Privacy Audit

**Files Audited:**
- `AbrEnergy/apps/users/api/v1/views/auth.py` (`ProfileView.destroy`, `check_last_super_admin_violation`)
- `AbrEnergy/apps/users/privacy.py` (`delete_user_account_and_anonymize`)
- All models with ForeignKeys to `users.User` across `AbrEnergy/apps/`

---

## 1. Controls Verification

| Control | Status | Verified Implementation |
|---|---|---|
| **Password Confirmation** | **PASS** | `ProfileView.destroy` (`auth.py:249-255`) requires valid `password` via `user.check_password(password)` for users with usable passwords. |
| **Last Super Admin Guard** | **PASS** | `check_last_super_admin_violation(user, is_deletion=True)` (`auth.py:35-60`) uses `User.objects.select_for_update().filter(role=UserRole.SUPER_ADMIN, is_active=True)` inside `transaction.atomic()` to block deleting the final active super admin (`400`). |
| **Atomic Transaction** | **PASS** | `ProfileView.destroy` wraps guard + deletion in `with transaction.atomic():` and `delete_user_account_and_anonymize` is decorated with `@transaction.atomic`. Verified by `test_account_deletion_rolls_back_atomically_on_error`. |
| **Share Token Revocation** | **PASS** | `EnergyCardShareToken.objects.filter(card_id__in=card_ids, is_active=True).update(is_active=False, revoked_at=now)` (`privacy.py:40-42`). |
| **EnergyCard PII Scrubbing** | **PASS** | `cards_qs.update(user=None, session_id=None, display_name="", phone_number="", phone_verified=False, phone_consent=False, sharing_consent=False, is_public=False, revoked_consent_at=now)` (`privacy.py:44-54`). |
| **CalculationHistory Detachment** | **PASS** | `CalculationHistory.objects.filter(user=user).update(user=None, session_id=None)` (`privacy.py:56-59`). |
| **ActivityLog Anonymization** | **PASS** | Scrubs `user=None`, `object_repr="[deleted-user]"`, `ip_address=None`, `user_agent=""`, and redacts `PII_KEYS` (`email`, `full_name`, `phone_number`, `phone`, `ip_address`) in `changes` (`privacy.py:61-75`). |
| **Refresh Token Blacklisting** | **PASS** | Explicitly creates `BlacklistedToken` for every `OutstandingToken.objects.filter(user=user)` (`privacy.py:78-86`). |
| **Auth & Anon Cookies Cleared** | **PASS** | `ProfileView.destroy` calls `_clear_auth_cookies(response)` and `clear_anonymous_session_cookie(response)` (`auth.py:265-267`). |
| **Old Access Token Invalidation** | **PASS** | `CookieJWTAuthentication.get_user(validated_token)` queries `User` by `user_id`; after `user.delete()`, any previously issued Access Token is immediately rejected with `401` (verified in `test_account_deletion_post_checks_and_last_super_admin_guard`). |

---

## 2. Foreign Key & Residual PII Inventory

All `ForeignKey` / `OneToOneField` references to `users.User` across `AbrEnergy/apps/`:
- `calculator.UserAchievement.user` (`CASCADE` — deleted)
- `calculator.UserProgress.user` (`CASCADE` — deleted)
- `notifications.Notification.recipient` (`CASCADE` — deleted), `actor` (`SET_NULL`)
- `calculator.EnergyCard.user` (`SET_NULL` — scrubbed & detached)
- `calculator.CalculationHistory.user` (`SET_NULL` — detached)
- `calculator.EnvironmentalFactor.approved_by` (`SET_NULL`)
- `core.ActivityLog.user` (`SET_NULL` — scrubbed)
- `articles.Article.author`, `gallery.GalleryItem.uploaded_by`, `media_manager.MediaFile.uploaded_by` (`SET_NULL`)
- `contacts.ContactRequest.assigned_to`, `contacts.ProjectInquiry.assigned_admin` (`SET_NULL`)

### Residual PII Finding (`AUD-01`, Medium)
- **Exact Location:** `AbrEnergy/apps/contacts/models.py` (`ContactRequest` lines 19-21: `full_name`, `email`, `phone`; `ProjectInquiry` lines 58-60: `name`, `phone`, `email`) and `AbrEnergy/apps/users/privacy.py`.
- **Detail:** Contact/Inquiry submissions are not linked to `users.User` by a submitter FK, so `delete_user_account_and_anonymize` does not query or scrub `ContactRequest` / `ProjectInquiry` rows matching the deleted user's `email` or `phone_number`.
- **EnergyCard Location Fields:** `EnergyCard.city` and `EnergyCard.province` are retained on anonymized/unpublished cards as non-direct location metadata.
