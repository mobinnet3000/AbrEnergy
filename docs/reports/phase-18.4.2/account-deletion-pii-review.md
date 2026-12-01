# Phase 18.4.2 — Account Deletion & Contact PII Review (AUD-01)

## 1. Scope Inspected
- `AbrEnergy/apps/contacts/models.py` (`ContactRequest`, `ProjectInquiry`)
- `AbrEnergy/apps/contacts/api/v1/views/contact.py` (`ContactCreateView`, `ProjectInquiryCreateView`, admin views)
- `AbrEnergy/apps/contacts/api/v1/serializers/contact.py` & `inquiry.py`
- `AbrEnergy/apps/users/privacy.py` (`delete_user_account_and_anonymize`)
- `AbrEnergy/apps/core/models.py` (`ActivityLog`)

## 2. Record Classification (A / B / C / D)

| Model / Record | Personal Data Fields | Ownership / FK to `users.User` | Classification | Account Deletion Behavior |
|---|---|---|---|---|
| `User` | `email`, `full_name`, `phone_number`, `password` | Primary account record | **A — Explicitly owned** | **Deleted** (`user.delete()`), cascading `UserProgress`, `UserAchievement`, `Notification`. |
| `EnergyCard` | `display_name`, `phone_number` | `user` FK (`SET_NULL`) | **A — Explicitly owned** | **Anonymized & Detached** (`user=None`, `session_id=None`, `display_name=""`, `phone_number=""`, `is_public=False`, `sharing_consent=False`, `phone_consent=False`); `EnergyCardShareToken` revoked. |
| `CalculationHistory` | `city`, `appliances`, `calculation_details` | `user` FK (`SET_NULL`) | **A — Explicitly owned** | **Detached** (`user=None`, `session_id=None`). |
| `ActivityLog` | `user`, `object_repr`, `ip_address`, `user_agent`, `changes` | `user` FK (`SET_NULL`) | **A — Explicitly owned** (when `user=user`) | **Anonymized** (`user=None`, `object_repr="[deleted-user]"`, `ip_address=None`, `user_agent=""`, `PII_KEYS` redacted in `changes`). |
| `OutstandingToken` / `BlacklistedToken` | JWT tokens for `user` | `user` FK | **A — Explicitly owned** | **Blacklisted** prior to `user.delete()`. |
| `ContactRequest` | `full_name`, `email`, `phone`, `message` | **None** (`assigned_to` is staff assignee only) | **B / C / D — Anonymous / Email-or-Phone-Only / Business Record** | **Preserved** (not auto-deleted or scrubbed by email/phone match). |
| `ProjectInquiry` | `name`, `phone`, `email`, `city`, `message` | **None** (`assigned_admin` is staff assignee only) | **B / C / D — Anonymous / Email-or-Phone-Only / Business Record** | **Preserved** (not auto-deleted or scrubbed by email/phone match). |

## 3. Remediation Decision & Unresolved Ownership Documentation
1. **Why `ContactRequest` and `ProjectInquiry` are NOT auto-deleted on email/phone match:**
   - Both endpoints (`ContactCreateView`, `ProjectInquiryCreateView`) are `AllowAny` public forms without a `submitted_by` / `user` ForeignKey.
   - Matching solely by `email` or `phone` creates **ambiguous ownership**: an unauthenticated visitor or third party could submit a form with another person's email/phone, or a legitimate customer inquiry/quote/warranty record may require operational/legal retention.
   - Automatically deleting or scrubbing rows by email/phone match risks destroying legitimate business records.
2. **What IS anonymized for authenticated submitters:**
   - When an authenticated user submits a `ContactRequest` or `ProjectInquiry`, `perform_create` writes an `ActivityLog` entry with `user=request.user` and `changes={"email": ...}`. Upon account deletion, `delete_user_account_and_anonymize` scrubs that `ActivityLog` entry (`user=None`, `object_repr="[deleted-user]"`, `changes["email"]="[redacted]"`).
3. **Unresolved Retention Decision (Deferred to Product/Legal Owner):**
   - If the business requires `ContactRequest` / `ProjectInquiry` PII erasure on account deletion, a future phase should add an explicit nullable `submitted_by` FK (populated only when authenticated at submission time) and a defined CRM retention/anonymization TTL policy, rather than heuristic email/phone matching.

## 4. Test Verification
`TestPhase1842AccountDeletionPIIReview.test_account_deletion_preserves_contact_and_inquiry_records_while_anonymizing_user_logs` (`AbrEnergy/apps/calculator/tests/test_phase18_4_2_hardening_and_isolation.py`) passed (`EXIT_CODE=0`), verifying:
- `User` is deleted.
- `ContactRequest` and `ProjectInquiry` with matching email/phone are preserved.
- `ActivityLog` created by the authenticated user during contact submission is anonymized (`user=None`, `object_repr="[deleted-user]"`, `changes["email"] == "[redacted]"`).
