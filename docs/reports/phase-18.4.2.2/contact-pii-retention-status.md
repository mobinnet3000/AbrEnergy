# Phase 18.4.2.2 — ContactRequest & ProjectInquiry PII Retention Status

**Status:** **DEFERRED** (Pending Product/Legal Owner Retention & Ownership Decision)

---

## 1. Inspected Models & Flows (`AbrEnergy/apps/contacts/`)
- **`ContactRequest`:** `full_name`, `email`, `phone`, `subject`, `message`, `admin_note`.
- **`ProjectInquiry`:** `name`, `phone`, `email`, `city`, `message`, `admin_note`.
- **Public Submission:** `ContactCreateView` (`/api/v1/contact/`) and `ProjectInquiryCreateView` (`/api/v1/project-inquiry/`) are `AllowAny` with `InquiryAnonRateThrottle` (`5/minute`).
- **Admin Access Control:**
  - `/api/v1/admin/contact-requests/` requires `IsSupportManager`.
  - `/api/v1/admin/project-inquiries/` requires `IsSupportManager | IsEngineer`.
  - Verified in `test_contact_and_inquiry_admin_endpoints_reject_anonymous_and_customer`: anonymous requests receive `401 Unauthorized` and customer requests receive `403 Forbidden`.

## 2. Why Retention Remains `DEFERRED`
- Neither model has a `submitted_by` `ForeignKey` to `users.User`.
- Heuristic deletion by email or phone number on account deletion is unsafe (could destroy third-party or legitimate business quotes/leads).
- No approved retention TTL exists in `DATA_RETENTION_POLICY`, and `cleanup_expired_data.py` intentionally does not hardcode unapproved TTLs.
- **Required Owner Decision:** Approve CRM retention durations (TTL), optional `submitted_by` FK for authenticated submissions, legal-hold rules, and verified erasure workflow.
