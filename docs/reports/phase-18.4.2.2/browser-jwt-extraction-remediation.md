# Phase 18.4.2.2 — Browser JWT Extraction Remediation

**Status:** **PASS** (Resolves **SEC-18.4.2.1-01 BLOCKER**)

---

## 1. Remediated Endpoints & Code Paths

| Vulnerability (Phase 18.4.2.1) | Remediation Applied | Verification Result |
|---|---|---|
| `POST /api/v1/auth/token/` (`BearerTokenObtainPairView`) issued raw `access` & `refresh` JWTs | Removed `BearerTokenObtainPairView` from `views/auth.py` and route from `urls/auth_urls.py` | Returns `404 Not Found`; no `eyJ` in response |
| `POST /api/v1/auth/token/refresh/` (`BearerTokenRefreshView`) issued raw `access` & `refresh` JWTs | Removed `BearerTokenRefreshView` from `views/auth.py` and route from `urls/auth_urls.py` | Returns `404 Not Found`; no `eyJ` in response |
| `POST /api/v1/auth/refresh/` accepted `{"refresh": "..."}` in JSON body and returned raw JWTs | `CookieTokenRefreshView.post` enforces CSRF, rejects JSON `refresh` with `400 Bad Request`, requires `abarenergy_refresh_token` cookie, and returns `{"detail": "Token refreshed"}` | Body-mode returns `400`; cookie-mode returns `200` with no raw JWTs |
| `POST /api/v1/auth/logout/` skipped CSRF if `{"refresh": "..."}` was passed in JSON body | `LogoutView.post` always enforces CSRF, rejects JSON `refresh` with `400 Bad Request`, and blacklists only `abarenergy_refresh_token` cookie | Body-mode returns `400`; missing CSRF returns `403` |
| `CookieJWTAuthentication` accepted `Authorization: Bearer` ahead of cookies | `CookieJWTAuthentication.authenticate` rejects any `Authorization` header with `AuthenticationFailed` (`401`) | `Bearer` alone or with cookie returns `401` |
| `CORS_EXPOSE_HEADERS` included `"Authorization"` | Removed `"Authorization"` from `CORS_EXPOSE_HEADERS` in `config/settings/base.py` | Only `["Content-Type"]` exposed |
| Unused frontend `authApi.refresh`, `tokens`, `setTokens`, `AuthTokens` | Removed from `src/api/index.ts`, `src/stores/auth-store.ts`, `src/types/index.ts` | Zero raw-JWT helpers or types in frontend |

---

## 2. Browser-Level Proof (Playwright & Pytest)

- In `e2e/phase-18-4-2-2-security-e2e.spec.ts`, browser JavaScript (`page.evaluate` `fetch` with `credentials: 'include'`) probed `/api/v1/auth/token/`, `/api/v1/auth/token/refresh/`, and body-mode `/api/v1/auth/refresh/`. All three failed (`404`, `404`, `400`) with zero `eyJ` JWT strings in response bodies (`evidence/e2e-sanitized-evidence.json`).
- `localStorage`, `sessionStorage`, and `document.cookie` contained no `access_token`, `refresh_token`, `abarenergy_access_token`, or `abarenergy_refresh_token`.
