# Phase 18.4.1 — Security Findings & Remediation Proposals

**Audit Scope:** Read-only independent verification of Phase 18.4 changes (`AnonymousSession`, Cookie Auth & CSRF, Ownership Isolation, Account Deletion, Migrations, Regression).

---

## Summary by Severity

- **Critical:** 0
- **High:** 0
- **Medium:** 2 (`AUD-01`, `AUD-02`)
- **Low / Info:** 3 (`AUD-03`, `AUD-04`, `AUD-05`)
- **Execution Blocker (Environment):** 1 (`AUD-06`)

---

## Detailed Findings

### AUD-01 (Medium) — Potential Residual PII in `ContactRequest` / `ProjectInquiry` on Account Deletion
- **Location:** `AbrEnergy/apps/users/privacy.py` (`delete_user_account_and_anonymize`), `AbrEnergy/apps/contacts/models.py` (`ContactRequest`, `ProjectInquiry`).
- **Observation:** `delete_user_account_and_anonymize` scrubs `EnergyCard`, detaches `CalculationHistory`, anonymizes `ActivityLog`, blacklists `OutstandingToken`, and deletes `User` (cascading `UserProgress`, `UserAchievement`, `Notification`). However, `ContactRequest` (`full_name`, `email`, `phone`, `message`) and `ProjectInquiry` (`name`, `phone`, `email`, `message`) have no user ownership FK (only `assigned_to`/`assigned_admin`), so if a registered user previously submitted a contact/inquiry form with their email or phone number, those rows are not anonymized upon account deletion.
- **Remediation Proposal:** In `delete_user_account_and_anonymize(user)`, optionally scrub matching `ContactRequest` and `ProjectInquiry` rows by `email__iexact=user.email` (and `phone=user.phone_number` when non-null) or document their legal/CRM retention policy explicitly in the privacy notice.

### AUD-02 (Medium) — Missing Explicit Ownership Matrix Cases in `test_phase18_4_security_auth_audit.py`
- **Location:** `AbrEnergy/apps/calculator/tests/test_phase18_4_security_auth_audit.py` (`TestPhase184OwnershipSeparation`).
- **Observation:** The Phase 18.4 suite explicitly tests User B -> User A, User B -> Anonymous A (even with anon cookie), and Forged/Legacy `X-Session-ID` -> Anonymous A. However, `test_phase18_4_security_auth_audit.py` does not explicitly assert:
  1. **Anonymous A -> User B:** An anonymous client (with its own valid `abarenergy_anon_session` cookie) attempting to read/modify User B's `EnergyCard`, `PDF`, or `CalculationHistory`.
  2. **`GET /api/v1/calculator/history/`** isolation across Anonymous A vs Anonymous B and User A vs User B.
  3. **`GET /api/v1/calculator/gamification/progress/`** isolation between Anonymous A (valid cookie) and Anonymous B (valid cookie).
- **Remediation Proposal:** Add explicit negative test cases in `TestPhase184OwnershipSeparation` covering Anonymous A -> User B, `CalculationHistoryView` list filtering, and `gamification_progress` isolation between two distinct valid anonymous cookies.

### AUD-03 (Low) — Legacy `"x-session-id"` Left in `CORS_ALLOW_HEADERS`
- **Location:** `AbrEnergy/config/settings/base.py:222`
- **Observation:** `CORS_ALLOW_HEADERS = [*default_headers, "x-session-id"]`. While the backend never reads or trusts `X-Session-ID`, keeping it in `CORS_ALLOW_HEADERS` is unnecessary.
- **Remediation Proposal:** Remove `"x-session-id"` from `CORS_ALLOW_HEADERS` in `base.py`.

### AUD-04 (Low) — Stale Docstring Reference in `gamification.py`
- **Location:** `AbrEnergy/apps/calculator/gamification.py:5`
- **Observation:** Module docstring still states `for authenticated users and anonymous sessions (via X-Session-ID).`.
- **Remediation Proposal:** Update docstring to reference server-side `AnonymousSession` UUIDs.

### AUD-05 (Info) — JWT Tokens Still Returned in Login/Register JSON Body
- **Location:** `AbrEnergy/apps/users/api/v1/views/auth.py` (`RegisterView.create`, `CustomTokenObtainPairView.post`, `CookieTokenRefreshView.post`).
- **Observation:** In addition to setting `HttpOnly` cookies, these endpoints still return `access` and `refresh` tokens in the JSON response body. Frontend (`auth-store.ts`, `axios.ts`) ignores them and never stores them in `localStorage`.
- **Remediation Proposal:** Keep only if non-browser Bearer API clients depend on it; otherwise omit raw tokens from JSON responses for browser-only deployments.

### AUD-06 (Blocker — Test Environment) — Playwright E2E Re-Run Blocked on Port 8000
- **Location:** `abr-energy-frontend/e2e/phase-18-4-security-e2e.spec.ts:6`, live process PID `21404` (`python.exe manage.py runserver` on `127.0.0.1:8000`).
- **Observation:** Port `8000` is bound to a running `manage.py runserver` connected to the main database. Running `phase-18-4-security-e2e.spec.ts` would mutate/create/delete records against `http://localhost:8000/api/v1` (the main DB), which violates the non-negotiable audit rule against modifying main DB data or stopping existing servers.
- **Remediation Proposal:** Run Playwright E2E against a dedicated isolated backend port/process configured with `config.settings.test` (`abrenv_test`) and `NEXT_PUBLIC_API_URL` pointing to that isolated port.
