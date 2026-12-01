# Phase 18.4.2.2.1 — Security Findings Register

**Audit Type:** Independent Read-Only Security Acceptance Audit  
**Overall Classification:** **ACCEPTED WITH DEFERRED ITEMS**  
*(Zero Critical, High, or Medium vulnerabilities identified.)*

---

## Summary of Findings

| ID | Severity | Title | Status |
|---|---|---|---|
| `FIND-01` | **Low** | Login and Registration endpoints do not enforce CSRF | Open (Non-blocking) |
| `FIND-02` | **Low** | Password change does not revoke existing refresh tokens | Open (Non-blocking) |
| `FIND-03` | **Informational** | `TokenViewBase` bypasses `CookieJWTAuthentication` on `/auth/login/` and `/auth/refresh/` | Informational |
| `FIND-04` | **Deferred** | `ContactRequest` and `ProjectInquiry` PII retention policy | **DEFERRED** (Policy pending) |

---

## Detailed Findings

### `FIND-01` — Login and Registration Endpoints Do Not Enforce CSRF
- **Severity:** **Low**
- **Evidence & Location:** `AbrEnergy/apps/users/api/v1/views/auth.py` (`RegisterView.create` L121-143, `CustomTokenObtainPairView.post` L151-165). Neither view calls `enforce_csrf(request)`, and `CustomTokenObtainPairView` inherits `authentication_classes = ()` from `TokenViewBase`.
- **Attack Scenario:** An attacker hosts a malicious page that submits a cross-site `POST` to `/api/v1/auth/login/` with the attacker's credentials, logging the victim's browser into the attacker's account (Login CSRF).
- **Impact:** Low. Attacker cannot read the response or extract cookies/tokens, and no sensitive user data is exposed; however, subsequent victim actions could be recorded under the attacker's account.
- **Identification:** Statically identified.
- **Recommended Remediation:** Call `enforce_csrf(request)` at the start of `CustomTokenObtainPairView.post()` and `RegisterView.create()` (frontend `axios.ts` already sends `X-CSRFToken` on all unsafe requests).
- **Acceptance Criteria:** `POST /api/v1/auth/login/` and `POST /api/v1/auth/register/` return `403 Forbidden` when `X-CSRFToken` is missing or invalid under `enforce_csrf_checks=True`.

---

### `FIND-02` — Password Change Does Not Revoke Existing Refresh Tokens
- **Severity:** **Low**
- **Evidence & Location:** `AbrEnergy/apps/users/api/v1/views/auth.py` (`ChangePasswordView.update` L247-253).
- **Attack Scenario:** If a user's refresh cookie was previously compromised on another device and the user changes their password, previously issued `OutstandingToken` refresh tokens remain valid until expiry (default 7 days).
- **Impact:** Low. Requires prior compromise of an `HttpOnly` refresh cookie.
- **Identification:** Statically identified.
- **Recommended Remediation:** Blacklist all `OutstandingToken` records for `user` inside `ChangePasswordView.update()` and optionally rotate the current session's auth cookies.
- **Acceptance Criteria:** Existing refresh cookies issued prior to password change fail with `401 Unauthorized` on `/api/v1/auth/refresh/`.

---

### `FIND-03` — `TokenViewBase` Bypasses `CookieJWTAuthentication` on `/auth/login/` and `/auth/refresh/`
- **Severity:** **Informational**
- **Evidence & Location:** `AbrEnergy/apps/users/api/v1/views/auth.py` (`CustomTokenObtainPairView` L146, `CookieTokenRefreshView` L168) inherit `authentication_classes = ()` from `rest_framework_simplejwt.views.TokenViewBase`.
- **Attack Scenario:** A client sends `Authorization: Bearer <token>` to `/api/v1/auth/login/` or `/api/v1/auth/refresh/`. Because `CookieJWTAuthentication` does not execute on these two views, the header is ignored rather than rejected with `401`.
- **Impact:** Informational only. Neither view uses `request.user` or `Authorization: Bearer` for authentication, and `CookieTokenRefreshView` explicitly calls `enforce_csrf(request)` and rejects JSON `refresh` tokens (`400`).
- **Identification:** Statically identified.
- **Recommended Remediation:** Optionally set `authentication_classes = (CookieJWTAuthentication,)` on `CookieTokenRefreshView` if uniform `401` rejection of `Authorization` headers is desired across 100% of endpoints.
- **Acceptance Criteria:** Sending `Authorization: Bearer ...` to `/api/v1/auth/refresh/` returns `401 Unauthorized`.

---

### `FIND-04` — `ContactRequest` and `ProjectInquiry` PII Retention Policy
- **Severity:** **Deferred (Policy)**
- **Evidence & Location:** `AbrEnergy/apps/contacts/models.py` (`ContactRequest` L5-38, `ProjectInquiry` L41-80), `AbrEnergy/apps/users/privacy.py`.
- **Attack Scenario:** Unauthenticated contact/inquiry submissions are retained indefinitely without an automated TTL or `submitted_by` FK linkage to `users.User`.
- **Impact:** Indefinite retention of submitter contact PII (`full_name`/`name`, `email`, `phone`, `message`), though admin access is strictly gated behind `IsSupportManager` / `IsEngineer`.
- **Identification:** Statically identified (matches Phase 18.4.2.2 `contact-pii-retention-status.md`).
- **Recommended Remediation:** Define an explicit business/legal retention TTL and implement cleanup via `cleanup_expired_data.py` once approved.
- **Acceptance Criteria:** Approved retention policy documented and enforced without ambiguous email/phone deletion.
