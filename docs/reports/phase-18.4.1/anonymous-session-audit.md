# Phase 18.4.1 — AnonymousSession Security Audit

**Files Audited:**
- `AbrEnergy/apps/calculator/session.py`
- `AbrEnergy/apps/calculator/models.py` (`AnonymousSession`)
- `AbrEnergy/apps/calculator/migrations/0010_anonymoussession.py`
- `AbrEnergy/apps/calculator/api/v1/views/calculator.py`
- `AbrEnergy/apps/calculator/api/v1/views/energy_card.py`
- `abr-energy-frontend/src/api/axios.ts`

---

## Verification Checklist (12 Controls)

| # | Control | Status | Verified Implementation |
|---|---|---|---|
| 1 | Server-side validation of signed cookie | **PASS** | `get_valid_anonymous_session` (`session.py:114-170`) verifies `signing.loads(raw_cookie, salt="abarenergy.anon_session.v1", max_age=ttl)` and queries `AnonymousSession` in DB. |
| 2 | Raw secret only on client; DB stores only hash | **PASS** | `create_anonymous_session` (`session.py:47-56`) generates `secrets.token_urlsafe(32)`, stores only SHA-256 hex digest in `AnonymousSession.token_hash` (`models.py:18`), and signs `{"sid": ..., "tok": raw_secret}` into the cookie. |
| 3 | Secure hash & constant-time comparison | **PASS** | `_hash_session_secret` uses `hashlib.sha256`; validation uses `hmac.compare_digest(anon_session.token_hash, expected_hash)` (`session.py:167`). |
| 4 | Expiration checked on every request | **PASS** | `signing.loads(..., max_age=ttl)` AND DB filter `expires_at__gt=timezone.now()` (`session.py:159`). |
| 5 | Revocation immediately invalidates session | **PASS** | `revoke_anonymous_session` sets `is_revoked=True, revoked_at=now`; `get_valid_anonymous_session` filters `is_revoked=False` (`session.py:158`). |
| 6 | Rotation invalidates previous token | **PASS** | `rotate_anonymous_session` (`session.py:89-101`) replaces `token_hash` with a new `secrets.token_urlsafe(32)` hash, causing `hmac.compare_digest` to fail for old cookies. |
| 7 | Replay of expired or revoked session rejected | **PASS** | Rejected by `expires_at__gt=timezone.now()`, `is_revoked=False`, and `SignatureExpired`. Verified in `test_forged_expired_revoked_and_rotated_session_cookies_rejected`. |
| 8 | Forged or tampered cookie rejected | **PASS** | `signing.loads` catches `BadSignature`, `SignatureExpired`, `ValueError`, `TypeError` and returns `None` (`session.py:138-140`). |
| 9 | Anonymous session without valid cookie created securely | **PASS** | `get_or_create_anonymous_session` (`session.py:179-190`) creates a new `AnonymousSession` only when `request.user` is unauthenticated and no valid cookie exists, then attaches cookie via `set_anonymous_session_cookie`. |
| 10 | CSRF enforced on state-changing requests | **PASS** | `get_valid_anonymous_session` calls `enforce_csrf(request)` whenever `raw_cookie` is present and `request.method not in ("GET", "HEAD", "OPTIONS", "TRACE")` (`session.py:133-134`), before signature loading. |
| 11 | Cookie Domain, Path, Secure, SameSite | **PASS** | `httponly=True`, `secure=not settings.DEBUG`, `samesite="Lax"`, `path="/api/v1/"`, `domain=getattr(settings, "AUTH_COOKIE_DOMAIN", None)` (`session.py:62-74`). |
| 12 | No other path trusts `X-Session-ID` | **PASS** | Full codebase search confirmed `X-Session-ID` and `abarenergy_session_id` are never read or trusted. `axios.ts:43-44` actively removes legacy `abarenergy_session_id` from `localStorage`. |

---

## Codebase Search Summary (`X-Session-ID`, `abarenergy_session_id`, `localStorage`, `session_id`)

- `AbrEnergy/apps/calculator/session.py:6, 124` — Docstring stating `X-Session-ID` is NEVER trusted.
- `AbrEnergy/apps/calculator/gamification.py:5` — Stale docstring comment `(via X-Session-ID)` (noted as Low finding `AUD-04`).
- `abr-energy-frontend/src/api/axios.ts:43-44` — Actively deletes legacy `abarenergy_session_id` from `localStorage`.
- `abr-energy-frontend/src/stores/auth-store.ts` — Uses `localStorage` only for `abarenergy_has_session` (`'1'` hint) and `locale`; actively removes `access_token` / `refresh_token`.
- All `session_id` usages in `calculator.py`, `energy_card.py`, and `gamification.py` source `session_id` exclusively from `get_valid_session_id(request)` / `get_or_create_anonymous_session(request)` (and force `session_id = None` for authenticated users).
