# Phase 18.4.2.2 — Authentication Security Architecture

**Status:** **PASS**

---

## 1. Browser-Only Cookie + CSRF Authentication Architecture

AbarEnergy's browser-facing API (`/api/v1/`) now enforces **exclusive `HttpOnly` cookie + CSRF authentication** for all interactive user sessions:

| Flow | Endpoint | Request Credentials | Response Body | Cookies Set / Cleared | CSRF Enforced |
|---|---|---|---|---|---|
| **CSRF Bootstrap** | `GET /api/v1/auth/csrf/` | None (`AllowAny`) | `{"csrfToken": "..."}` | Sets `csrftoken` (`HttpOnly`, `SameSite=Lax`, `Secure=not DEBUG`) | N/A (`GET`) |
| **Register** | `POST /api/v1/auth/register/` | `email`, `password`, `password_confirm`, `full_name` | `{"user": {...}}` (no JWTs) | Sets `abarenergy_access_token` (`path=/api/v1/`) & `abarenergy_refresh_token` (`path=/api/v1/auth/`) | Recommended by SPA |
| **Login** | `POST /api/v1/auth/login/` | `email`, `password` | `{"user": {...}}` (no JWTs) | Sets `abarenergy_access_token` & `abarenergy_refresh_token` | Recommended by SPA |
| **Refresh** | `POST /api/v1/auth/refresh/` | `abarenergy_refresh_token` cookie (JSON `refresh` rejected with `400`) | `{"detail": "Token refreshed"}` (no JWTs) | Rotates `abarenergy_access_token` & `abarenergy_refresh_token`; blacklists old refresh | **Yes (`enforce_csrf`)** |
| **Logout** | `POST /api/v1/auth/logout/` | `abarenergy_refresh_token` cookie (JSON `refresh` rejected with `400`) | `{"detail": "Successfully logged out"}` | Blacklists refresh cookie; deletes `abarenergy_access_token` & `abarenergy_refresh_token` | **Yes (`enforce_csrf`)** |
| **Protected API** | Any `IsAuthenticated` / unsafe view | `abarenergy_access_token` cookie | Resource JSON | None | **Yes (`enforce_csrf` on unsafe methods)** |

---

## 2. `CookieJWTAuthentication` Precedence & Conflict Policy

Implemented in `AbrEnergy/apps/users/authentication.py`:
1. **Explicit Rejection of `Authorization: Bearer`:** If `self.get_header(request)` is non-`None`, `CookieJWTAuthentication.authenticate()` immediately raises `AuthenticationFailed("Bearer authentication is not supported; use HttpOnly cookie authentication.")`.
2. **No Ambiguous Fallback:**
   - Sending `Authorization: Bearer <token>` alongside a valid `HttpOnly` cookie fails deterministically with `401 Unauthorized` (no identity switching).
   - Sending `Authorization: Bearer <token>` on an `AllowAny` endpoint fails with `401 Unauthorized` (never silently treated as anonymous).
   - Sending an invalid or expired `abarenergy_access_token` cookie raises `InvalidToken` (`401 Unauthorized`) without falling back to anonymous or another identity.
3. **CSRF Enforcement:** All cookie-authenticated requests using unsafe HTTP methods (`POST`, `PUT`, `PATCH`, `DELETE`) must pass `enforce_csrf(request)`.

---

## 3. Future Machine-to-Machine (M2M) Integration Contract (Not Implemented)

Repository-wide inspection confirmed **zero** verified external non-browser consumers. Per security policy, no speculative M2M infrastructure was added. If a future non-browser integration is approved, it must use a separate M2M contract:
- Independently provisioned credentials (hashed API keys or OAuth2 `client_credentials`), never ordinary user password exchange.
- Least-privilege scopes, credential rotation/revocation, short-lived tokens, rate limiting, and secret-free audit logging.
- Isolated from browser-facing `/api/v1/auth/` origins and cookie paths.
