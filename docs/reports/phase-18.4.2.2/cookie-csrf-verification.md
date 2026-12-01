# Phase 18.4.2.2 — Cookie & CSRF Verification

**Status:** **PASS**

---

## 1. Cookie Attributes (`_set_auth_cookies` in `views/auth.py` & `settings/base.py`)

| Cookie | `HttpOnly` | `Secure` (when `DEBUG=False`) | `SameSite` | `Path` | Verified In |
|---|---|---|---|---|---|
| `abarenergy_access_token` | `True` | `True` | `Lax` | `/api/v1/` | `test_06_and_07_cookies_are_httponly_and_secure_in_production` + Playwright |
| `abarenergy_refresh_token` | `True` | `True` | `Lax` | `/api/v1/auth/` | `test_06_and_07_cookies_are_httponly_and_secure_in_production` + Playwright |
| `abarenergy_anon_session` | `True` | `True` | `Lax` | `/api/v1/` | `test_phase18_4_security_auth_audit.py` + Playwright |
| `csrftoken` | `True` | `True` | `Lax` | `/` | `settings/base.py:226-229` |

---

## 2. CSRF Enforcement Verification

- **Missing `X-CSRFToken` on unsafe cookie-authenticated request (`PATCH /api/v1/users/me/`, `POST /api/v1/auth/refresh/`, `POST /api/v1/auth/logout/`):** `403 Forbidden` (verified in `test_08_09_10_csrf_enforcement_on_unsafe_cookie_requests` and Playwright).
- **Invalid `X-CSRFToken`:** `403 Forbidden` (verified in `test_08_09_10_csrf_enforcement_on_unsafe_cookie_requests` and Playwright).
- **Valid `X-CSRFToken`:** `200 OK` (verified in `test_08_09_10_csrf_enforcement_on_unsafe_cookie_requests` and Playwright).
- **Rotation & Blacklisting:** Refresh rotates `abarenergy_refresh_token` and blacklists the previous refresh token; replaying an old or logged-out refresh cookie returns `401 Unauthorized`.
