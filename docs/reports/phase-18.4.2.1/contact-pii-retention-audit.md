# Phase 18.4.2.1 — ContactRequest & ProjectInquiry PII Retention Audit

**Classification:** **DEFERRED**  
**Scope:** Read-only audit of `ContactRequest`, `ProjectInquiry`, serializers, write endpoints, retention/cleanup commands, and privacy documentation.

---

## 1. Personal Data Fields Identified

- **`ContactRequest` (`AbrEnergy/apps/contacts/models.py:5-38`):**
  - `full_name` (`CharField(max_length=255)`) — PII
  - `email` (`EmailField()`) — PII
  - `phone` (`CharField(max_length=20)`) — PII
  - `subject` (`CharField(max_length=500)`), `message` (`TextField()`), `admin_note` (`TextField()`) — may contain PII
- **`ProjectInquiry` (`AbrEnergy/apps/contacts/models.py:41-80`):**
  - `name` (`CharField(max_length=255)`) — PII
  - `phone` (`CharField(max_length=20)`) — PII
  - `email` (`EmailField(blank=True, default="")`) — PII
  - `city` (`CharField(max_length=100)`) — location data
  - `message` (`TextField()`), `admin_note` (`TextField()`) — may contain PII
- **Serializers & Write Endpoints:**
  - `ContactRequestCreateSerializer` (`AbrEnergy/apps/contacts/api/v1/serializers/contact.py:34-60`) & `ContactCreateView` (`AbrEnergy/apps/contacts/api/v1/views/contact.py:19-50`, `AllowAny`, `InquiryAnonRateThrottle`).
  - `ProjectInquiryCreateSerializer` (`contact.py:83-116`) & `ProjectInquiryCreateView` (`views/contact.py:109-140`, `AllowAny`, `InquiryAnonRateThrottle`).
  - Admin update serializers/views (`ContactAdminDetailView`, `ProjectInquiryAdminDetailView`) require `IsSupportManager` (or `IsEngineer`).

---

## 2. Ownership & Linkage Analysis

- **Records linked to a registered user with certainty:** **None** in `ContactRequest` or `ProjectInquiry` tables themselves. Neither model has a `submitted_by` / `user` `ForeignKey` to `users.User`. (`assigned_to` and `assigned_admin` are staff-assignee FKs only.)
- **Anonymous or ambiguously associated records:** **All** `ContactRequest` and `ProjectInquiry` records are anonymous or only ambiguously associated via `email` / `phone` strings. Because `ContactCreateView` and `ProjectInquiryCreateView` are `AllowAny` public endpoints, any unauthenticated visitor can submit another person's email or phone number.
- **Audit log linkage:** `ContactCreateView.perform_create` (`views/contact.py:35-42`) logs `ActivityLog` with `user=self.request.user if self.request.user.is_authenticated else None` and `changes={"email": instance.email, ...}`. `ProjectInquiryCreateView.perform_create` (`views/contact.py:125-132`) always logs `user=None`.

---

## 3. Retention, Cleanup, and Privacy Policy Status

1. **No approved retention period exists in the repository:**
   - `AbrEnergy/apps/calculator/management/commands/cleanup_expired_data.py:1-109` explicitly states: *"No unapproved retention durations are hardcoded or auto-scheduled."*
   - `settings.DATA_RETENTION_POLICY` is not defined in `base.py` or `production.py`.
   - Furthermore, `cleanup_expired_data.py` only covers `EnergyCardShareToken`, `EnergyCard`, `CalculationHistory`, `UserProgress`, `UserAchievement`, and `ActivityLog` — it does **not** include `ContactRequest` or `ProjectInquiry`.
2. **No privacy policy / legal notice exists:**
   - Prior discovery (`docs/reports/phase-12.16-full-site-implementation-blueprint.md:146,289,435`) confirms there are no `/privacy` or `/terms` routes or approved legal/privacy copy.
3. **Indefinite retention:**
   - Because no cleanup policy, retention TTL, or legal-hold flag exists, `ContactRequest` and `ProjectInquiry` records are currently retained **indefinitely**.
4. **Independent deletion requests:**
   - There is **no** user-facing endpoint or workflow to request deletion/anonymization of contact/inquiry PII independently from account deletion, and no `DELETE` API endpoint on `ContactAdminDetailView` or `ProjectInquiryAdminDetailView` (only `RetrieveUpdateAPIView`).

---

## 4. Concept Distinction & Required Product-Owner Decisions

| Concept | Current Status in AbarEnergy |
|---|---|
| **Account deletion** | Implemented for `User` + owned `EnergyCard`, `CalculationHistory`, `ActivityLog`, `OutstandingToken`. |
| **PII anonymization** | Implemented for `EnergyCard` and `ActivityLog` on account deletion; **not** implemented for `ContactRequest` / `ProjectInquiry`. |
| **Business-record retention** | `ContactRequest` / `ProjectInquiry` are preserved to avoid destroying quotes/leads via ambiguous email/phone matching. |
| **Retention expiry** | **Not defined** (no approved TTL in `DATA_RETENTION_POLICY` and no cleanup handler for `contacts` app). |
| **Legal hold** | **Not implemented** (no `legal_hold` flag or workflow). |
| **Unresolved ownership** | Neither model records `submitted_by` FK; email/phone matching is unsafe for auto-deletion. |

**Required Product/Legal Owner Decisions (Deferred):**
1. Define approved retention durations (TTL) for `ContactRequest` and `ProjectInquiry` (e.g., closed/rejected vs. active/accepted inquiries).
2. Decide whether authenticated submissions should record a nullable `submitted_by` FK (`SET_NULL`) for verifiable ownership.
3. Define a verified-request erasure/anonymization workflow (e.g., support/admin redaction or email-verified erasure) and legal-hold exceptions.
