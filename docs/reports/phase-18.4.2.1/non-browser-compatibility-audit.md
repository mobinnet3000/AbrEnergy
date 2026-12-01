# Phase 18.4.2.1 — Non-Browser Compatibility Audit

**Classification:** **DEFERRED** (Blocked for unauthenticated browser-accessible `/auth/token/` until architecture is decided)  
**Scope:** Evaluation of non-browser Bearer authentication compatibility and safe remediation options (no code changes made).

---

## 1. Current State in Repository

- `CookieJWTAuthentication` (`AbrEnergy/apps/users/authentication.py:22-40`) accepts `Authorization: Bearer <token>` first (lines 29-31) and falls back to `abarenergy_access_token` `HttpOnly` cookie + `enforce_csrf()` (lines 33-40).
- `BearerTokenObtainPairView` (`/api/v1/auth/token/`) and `BearerTokenRefreshView` (`/api/v1/auth/token/refresh/`) in `AbrEnergy/apps/users/api/v1/views/auth.py:168-188` issue raw JWTs in JSON with `AllowAny` permissions and no client-credential or non-browser verification.
- `CookieTokenRefreshView` (`/api/v1/auth/refresh/`, lines 191-218) also returns raw JWTs in JSON whenever `{"refresh": "..."}` is provided in the request body.
- Existing tests (`AbrEnergy/apps/users/tests/test_auth_phase1.py:28-56`, `test_phase12_35_functional_security_audit.py:38-96`, `test_phase18_4_2_hardening_and_isolation.py:152-182`) test Bearer token flows using `/api/v1/auth/token/`, `/api/v1/auth/token/refresh/`, and `/api/v1/auth/refresh/`.
- **No** OAuth2 client-credentials, API key, mTLS, or separate service-account credential mechanism currently exists in the repository.

---

## 2. Evaluation of Remediation Options

### Option A — Strict Cookie-Only Authentication for All Interactive User Logins (Disable `/auth/token/` & Body-Mode `/auth/refresh/`)
- **Mechanism:** Remove or disable `BearerTokenObtainPairView` (`/api/v1/auth/token/`), `BearerTokenRefreshView` (`/api/v1/auth/token/refresh/`), and the JSON-body fallback in `CookieTokenRefreshView` (`/api/v1/auth/refresh/`).
- **Pros:** Completely eliminates browser JS ability to obtain raw JWTs with user credentials.
- **Cons:** Breaks any external CLI, mobile app, or third-party script that relies on username/password -> Bearer JWT.
- **Assessment:** Safest option if AbarEnergy currently has **only** the Next.js web frontend and internal/test clients (no external mobile/CLI consumers in production).

### Option B — Separate Non-Browser API Authentication Contract (Dedicated Provisioned Credentials / API Keys / OAuth2 Client Credentials)
- **Mechanism:** Keep browser users strictly on `HttpOnly` cookie + CSRF (`/api/v1/auth/login/`, `/register/`, `/refresh/`). For non-browser integrations (machine-to-machine or server-to-server), introduce separately provisioned credentials (e.g., hashed API keys, OAuth2 client credentials with `client_id` + `client_secret`, or scoped service accounts) that are never issued to or stored in browser bundles.
- **Pros:** Establishes a real cryptographic/credential boundary rather than relying on URL naming or spoofable headers (`User-Agent`, `Origin`, `X-Client-Type`).
- **Cons:** Does not support public native mobile apps acting on behalf of end users without OAuth2 PKCE (and PKCE in a browser still shouldn't be mixed with cookie-only guarantees).

### Option C — Explicit API Versioning & CORS/Origin Hardening (Insufficient Alone)
- **Mechanism:** Moving Bearer endpoints to `/api/v2/auth/` or tightening `CORS_ALLOWED_ORIGINS` does **not** prevent same-origin JS / XSS or browser extensions from calling them.
- **Assessment:** **Insufficient as a security boundary**; can only complement Option A or Option B.

---

## 3. Required Owner Decision

The product/security owner must decide:
1. Are there any **production** non-browser clients (mobile apps, CLI tools, third-party integrations) that currently require password-based raw JWT issuance?
2. If **no**: disable `/api/v1/auth/token/`, `/api/v1/auth/token/refresh/`, and body-mode `/api/v1/auth/refresh/` (Option A).
3. If **yes**: define whether those clients are machine-to-machine (use separately provisioned API keys / client credentials under Option B) or end-user native apps (requires a separate OAuth2 / dedicated auth architecture isolated from the web origin).
