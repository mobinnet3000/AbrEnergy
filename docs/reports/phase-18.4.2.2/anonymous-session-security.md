# Phase 18.4.2.2 — Anonymous Session Security Regression

**Status:** **PASS**

---

## 1. Verified Security Controls (`AbrEnergy/apps/calculator/session.py`)

1. **Signed `HttpOnly` Cookie:** `abarenergy_anon_session` is signed with `django.core.signing.dumps(..., salt="abarenergy.anon_session.v1")`, `HttpOnly=True`, `Secure=not settings.DEBUG`, `SameSite="Lax"`, `Path="/api/v1/"`.
2. **Random Secret & Hash-Only DB Storage:** `secrets.token_urlsafe(32)` is generated per session; only `SHA-256(raw_secret)` (`token_hash`) is persisted in `AnonymousSession`.
3. **Constant-Time Verification:** `hmac.compare_digest(anon_session.token_hash, expected_hash)` prevents timing side-channels.
4. **Expiration & Revocation:** `get_valid_anonymous_session` enforces `is_revoked=False`, `expires_at__gt=timezone.now()`, and `max_age=get_anon_session_ttl_seconds()`.
5. **Token Rotation:** `rotate_anonymous_session` generates a new secret, updates `token_hash` and `rotated_at`, and invalidates prior cookies.
6. **Zero Trust in `X-Session-ID`:** Legacy client-supplied `X-Session-ID` headers are never trusted for ownership or data access.
7. **Strict Identity Separation:** Authenticated users (`request.user.is_authenticated`) always return `None` from `get_valid_anonymous_session` and never fall back to anonymous session ownership.

## 2. Regression Test Results
- `test_phase18_4_security_auth_audit.py`: All anonymous session, forged/expired/revoked/rotated cookie, and cross-user isolation tests **PASSED**.
- Playwright E2E (`phase-18-4-2-2-security-e2e.spec.ts`): Anonymous calculator creates `HttpOnly` `abarenergy_anon_session` (absent from `document.cookie` and `localStorage`); spoofed `X-Session-ID` from another browser context receives `403` on Energy Card GET; public Energy Card link renders cleanly.
