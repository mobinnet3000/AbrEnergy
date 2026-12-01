# Phase 18.4.2.2 — Pre-Implementation Findings

**Date:** 2026-11-25  
**Repository:** `E:\Ilia Jamali\prog\abar\AbrEnergy` (branch `master`)  
**Status:** Pre-Implementation Inspection Complete

---

## 1. Prior Reports Reviewed
- `docs/reports/phase-18.4.2/` (all reports and evidence verified)
- `docs/reports/phase-18.4.2.1/` (`security-findings.md`, `browser-jwt-bypass-audit.md`, `non-browser-compatibility-audit.md`, `contact-pii-retention-audit.md`, `account-deletion-privacy-audit.md`, `final-report-fa.md`)

## 2. Inspected Implementations & Repository Search Findings

### 2.1 Backend Authentication & JWT Issuance
- `AbrEnergy/apps/users/api/v1/urls/auth_urls.py`:
  - `POST /api/v1/auth/register/` (`RegisterView`) — sets `HttpOnly`, `SameSite=Lax`, `Secure=not DEBUG` cookies; returns `{"user": ...}`.
  - `POST /api/v1/auth/login/` (`CustomTokenObtainPairView`) — pops `access`/`refresh`, sets `HttpOnly` cookies; returns `{"user": ...}`.
  - `POST /api/v1/auth/token/` (`BearerTokenObtainPairView`) — **BLOCKER**: public `AllowAny` endpoint returning raw `access` and `refresh` JWTs in JSON for ordinary user credentials.
  - `POST /api/v1/auth/token/refresh/` (`BearerTokenRefreshView`) — **BLOCKER**: public `AllowAny` endpoint returning raw `access` and `refresh` JWTs in JSON.
  - `POST /api/v1/auth/refresh/` (`CookieTokenRefreshView`) — **BLOCKER**: when `{"refresh": "..."}` is sent in JSON body, skips `enforce_csrf` and returns raw `access` and `refresh` JWTs in JSON.
  - `POST /api/v1/auth/logout/` (`LogoutView`) — accepts optional `body_refresh` which skips `enforce_csrf` if provided alongside a refresh cookie.
- `AbrEnergy/apps/users/authentication.py`:
  - `CookieJWTAuthentication` checks `Authorization: Bearer <token>` first and falls back to `abarenergy_access_token` `HttpOnly` cookie with `enforce_csrf`. It does not reject `Authorization: Bearer` when no verified Bearer consumer exists, nor does it explicitly reject conflicting `Bearer` + `Cookie` credentials.

### 2.2 Real Consumers of Legacy Bearer Endpoints
Repository-wide search (`git grep`) confirmed:
- **Zero** production or frontend consumers use `/api/v1/auth/token/`, `/api/v1/auth/token/refresh/`, or body-mode `/api/v1/auth/refresh/`.
- Only 3 backend test files (`test_auth_phase1.py`, `test_phase12_35_functional_security_audit.py`, `test_phase18_4_2_hardening_and_isolation.py`) and 3 standalone manual dev scripts (`test_api.py`, `test_customer.py`, `test_full.py`) reference them.
- **Decision:** Remove `/api/v1/auth/token/`, `/api/v1/auth/token/refresh/`, JSON-body refresh acceptance in `/api/v1/auth/refresh/` and `/api/v1/auth/logout/`, and Bearer authentication in `CookieJWTAuthentication`. Document machine-to-machine auth as a future integration contract only (no speculative infrastructure).

### 2.3 Frontend Auth & Storage
- `abr-energy-frontend/src/api/axios.ts`, `src/stores/auth-store.ts`, `src/app/[locale]/(auth)/login/page.tsx`, and `register/page.tsx` exclusively use `HttpOnly` cookies (`withCredentials: true`) + `X-CSRFToken` without storing JWTs in `localStorage` or `sessionStorage`.
- Residual dead/legacy code to clean up: `authApi.refresh(refresh: string)` and `authApi.logout(refresh?: string)` in `src/api/index.ts`, `tokens`/`setTokens` in `src/stores/auth-store.ts`, and `AuthTokens` in `src/types/index.ts`.

### 2.4 Anonymous Session, Account Deletion, and Contact/Inquiry PII
- `AbrEnergy/apps/calculator/session.py`: Signed `HttpOnly` `abarenergy_anon_session` cookie, `secrets.token_urlsafe(32)`, SHA-256 `token_hash` in `AnonymousSession`, `hmac.compare_digest`, rotation, revocation, CSRF on unsafe methods, no trust in `X-Session-ID`, strict auth/anon separation.
- `AbrEnergy/apps/users/privacy.py`: Atomic `delete_user_account_and_anonymize` revokes share tokens, scrubs `EnergyCard`, detaches `CalculationHistory`, anonymizes `ActivityLog`, blacklists `OutstandingToken`, deletes `User` (cascading progress/achievements/notifications), and clears cookies.
- `AbrEnergy/apps/contacts/models.py` & `views/contact.py`: `ContactRequest` and `ProjectInquiry` have no `submitted_by` FK and no approved retention TTL; retention policy remains `DEFERRED` pending product/legal owner approval.
