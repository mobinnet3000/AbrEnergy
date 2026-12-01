# Phase 18.4.2.1 — Consolidated Security Findings

**Overall Status:** **REJECTED / BLOCKED**

---

## 1. Classification Summary

| Audit Area | Decision | Key Reference |
|---|---|---|
| **Browser JWT bypass risk** | **BLOCKER** | [browser-jwt-bypass-audit.md](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-18.4.2.1/browser-jwt-bypass-audit.md) |
| **Non-browser compatibility** | **DEFERRED** | [non-browser-compatibility-audit.md](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-18.4.2.1/non-browser-compatibility-audit.md) |
| **ContactRequest and ProjectInquiry PII** | **DEFERRED** | [contact-pii-retention-audit.md](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-18.4.2.1/contact-pii-retention-audit.md) |
| **Account deletion privacy** | **DEFERRED** | [account-deletion-privacy-audit.md](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-18.4.2.1/account-deletion-privacy-audit.md) |
| **Phase 18.4.2 test evidence** | **VERIFIED** | [phase-18.4.2-evidence-verification.md](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-18.4.2.1/phase-18.4.2-evidence-verification.md) |

---

## 2. Findings Register

### SEC-18.4.2.1-01 (CRITICAL / BLOCKER): Browser JavaScript Can Obtain Raw JWTs via `/api/v1/auth/token/`, `/api/v1/auth/token/refresh/`, and Body-Mode `/api/v1/auth/refresh/`
- **Files:** `AbrEnergy/apps/users/api/v1/views/auth.py:168-218`, `AbrEnergy/apps/users/api/v1/urls/auth_urls.py:10-13`, `AbrEnergy/apps/users/authentication.py:22-40`.
- **Issue:** `BearerTokenObtainPairView` and `BearerTokenRefreshView` have no authentication, permission, CSRF, or non-browser client-credential boundary. Any same-origin script (XSS), browser extension, or `CORS_ALLOWED_ORIGINS` origin can submit ordinary user credentials to `POST /api/v1/auth/token/` and receive raw `access` and `refresh` JWTs in JSON, then authenticate via `Authorization: Bearer <token>` (bypassing `HttpOnly` cookies and CSRF). `CookieTokenRefreshView` also returns raw JWTs in JSON when `{"refresh": "..."}` is sent in the body.
- **Required Action:** Owner decision on whether non-browser password-based JWT issuance is needed at all; if not, disable `/auth/token/`, `/auth/token/refresh/`, and body-mode `/auth/refresh/`. If needed for machine-to-machine clients, replace with separately provisioned non-browser credentials (API keys / OAuth2 client credentials).

### SEC-18.4.2.1-02 (DEFERRED): Indefinite PII Retention in `ContactRequest` and `ProjectInquiry`
- **Files:** `AbrEnergy/apps/contacts/models.py:5-80`, `AbrEnergy/apps/contacts/api/v1/views/contact.py:19-140`, `AbrEnergy/apps/users/privacy.py:25-96`, `AbrEnergy/apps/calculator/management/commands/cleanup_expired_data.py:1-109`.
- **Issue:** `ContactRequest` and `ProjectInquiry` store PII (`full_name`/`name`, `email`, `phone`, `message`), have no `submitted_by` FK, are preserved on account deletion, have no retention TTL in `DATA_RETENTION_POLICY`, are excluded from `cleanup_expired_data.py`, and have no independent erasure/anonymization workflow.
- **Required Action:** Product/legal owner decision on CRM retention durations, optional `submitted_by` FK for authenticated submissions, and verified erasure/legal-hold rules.

### SEC-18.4.2.1-03 (LOW / CLEANUP NOTE): Residual Unused Bearer Helper & Store Types in Frontend
- **Files:** `abr-energy-frontend/src/api/index.ts:21-24` (`authApi.refresh(refresh: string)`), `abr-energy-frontend/src/stores/auth-store.ts:20,26,53-61` (`tokens`, `setTokens`).
- **Issue:** Unused by runtime login/register/refresh flows, which correctly use `HttpOnly` cookies + CSRF without `localStorage`/`sessionStorage` JWT storage, but should be cleaned up once backend remediation is approved.
