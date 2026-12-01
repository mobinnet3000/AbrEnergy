# Phase 18.4 — Security Architecture & Anonymous Session Audit

## 1. Executive Summary
In Phase 18.3, registered user authentication was migrated to `HttpOnly` JWT cookies with CSRF protection, while anonymous calculator sessions still relied on a client-generated `X-Session-ID` header stored in `localStorage` (`abarenergy_session_id`).
In Phase 18.4, that gap is closed: anonymous sessions are now backed by a **server-side `AnonymousSession` model** (storing only the SHA-256 `token_hash` of a 256-bit secret, `expires_at`, `is_revoked`, `revoked_at`, and `rotated_at`) and delivered via a **Django-signed `HttpOnly` cookie** (`abarenergy_anon_session`).

## 2. Audit of Previous `X-Session-ID` Endpoints & Risks

| Endpoint / View | Previous Source | Server Validation | Previous Access Model | Identified Risk (Pre-18.4) | Phase 18.4 Remediation |
|---|---|---|---|---|---|
| `POST /api/v1/calculator/calculate/` (`solar_calculate`) | `X-Session-ID` header | Regex `^[A-Za-z0-9_-]{16,128}$` | Identifier + Ownership + Gamification | Client-supplied ID in `localStorage` (XSS-stealable, spoofable); random UUID saved if missing | Issues/validates `AnonymousSession` + signed `HttpOnly` cookie `abarenergy_anon_session`; authenticated users store `session_id=None` |
| `POST /api/v1/calculator/off-grid/` (`off_grid_calculate`) | `X-Session-ID` header | Regex only | Identifier + Ownership | Same as `solar_calculate` | Issues/validates `AnonymousSession` + signed `HttpOnly` cookie; authenticated users store `session_id=None` |
| `GET /api/v1/calculator/history/` (`CalculationHistoryView`) | `IsAuthenticated` (`request.user`) / `get_queryset` fallback | Regex only | `user` or `session_id` in `get_queryset` | `get_queryset` still referenced `X-Session-ID` | Uses `get_valid_session_id(request)` (signed cookie only); `IsAuthenticated` enforced |
| `POST /api/v1/calculator/pdf/` (`export_calculation_pdf`) | `X-Session-ID` header | Regex + `check_history_ownership` | Ownership | Attacker with leaked/guessed `X-Session-ID` could export PDF; authenticated user could fall back to `X-Session-ID` | Signed `HttpOnly` cookie only; authenticated users NEVER fall back to anonymous session |
| `POST /api/v1/calculator/cards/` (`create_energy_card`) | `X-Session-ID` header | Regex + `check_history_ownership` | Ownership | Authenticated user could claim anonymous `hist` via `X-Session-ID` | Strict separation: auth users only access `hist.user_id == user.id`; anon uses signed cookie |
| `GET/DELETE /api/v1/calculator/cards/<pk>/` (`get_energy_card`) | `X-Session-ID` header | Regex + `check_card_ownership` | Ownership | Spoofable `X-Session-ID` allowed reading/deleting anonymous cards | Signed `HttpOnly` cookie + CSRF on `DELETE` |
| `POST /api/v1/calculator/cards/<pk>/publish/` | `X-Session-ID` header | Regex + `check_card_ownership` | Ownership | Spoofable `X-Session-ID` allowed publishing/overwriting phone; admin publishing mutated anon gamification | Signed `HttpOnly` cookie + CSRF; `sid = None` for authenticated users |
| `POST /api/v1/calculator/cards/<pk>/revoke/` | `X-Session-ID` header | Regex + `check_card_ownership` | Ownership | Spoofable `X-Session-ID` allowed revoking another user's public card | Signed `HttpOnly` cookie + CSRF |
| `POST /api/v1/calculator/cards/<pk>/regenerate-token/` | `X-Session-ID` header | Regex + `check_card_ownership` | Ownership | Spoofable `X-Session-ID` allowed rotating & stealing share token | Signed `HttpOnly` cookie + CSRF |
| `POST /api/v1/calculator/cards/<pk>/download/` | `X-Session-ID` header | Regex + `check_card_ownership` | Ownership | Spoofable `X-Session-ID` allowed downloading private PNG | Signed `HttpOnly` cookie + CSRF |
| `GET /api/v1/calculator/gamification/progress/` | `X-Session-ID` header | Regex | Read Progress & Achievements | Spoofable `X-Session-ID` exposed another anonymous session's progress | Signed `HttpOnly` cookie only |
| `GET /api/v1/calculator/cards/public/<token>/` | URL `<token>` | SHA-256 `token_hash`, `is_active`, `is_public`, `sharing_consent` | Public approved fields only | None (does not use `session_id`) | Unchanged; verified no PII leakage |

## 3. Target Architecture Details

### 3.1. Why Signed Cookie Alone Was Insufficient
A signed cookie (`django.core.signing`) prevents **tampering**, but by itself cannot prevent **replay** of a previously valid cookie or allow **server-side revocation**. Therefore, Phase 18.4 pairs Django's standard `signing.dumps` / `signing.loads` (`salt="abarenergy.anon_session.v1"`) with the server-side `AnonymousSession` table:
- **Cookie Attributes:**
  - Name: `abarenergy_anon_session`
  - `HttpOnly=True`
  - `Secure=not settings.DEBUG` (`True` in Production & Test)
  - `SameSite="Lax"`
  - `Path="/api/v1/"`
  - `max_age`: `ANON_SESSION_TTL_DAYS * 86400` (default 30 days, configurable)
  - `domain`: `settings.AUTH_COOKIE_DOMAIN` (optional)
- **Server-Side Verification (`AbrEnergy/apps/calculator/session.py`):**
  1. Rejects immediately if `request.user.is_authenticated` (strict separation).
  2. Ignores `X-Session-ID` header completely.
  3. Enforces CSRF (`enforce_csrf(request)`) on unsafe methods (`POST`, `PUT`, `PATCH`, `DELETE`) when `abarenergy_anon_session` cookie is present.
  4. Verifies HMAC signature and `max_age` via `signing.loads`.
  5. Queries `AnonymousSession(id=sid, is_revoked=False, expires_at__gt=now)` and verifies `hmac.compare_digest(token_hash, sha256(tok))`.
- **Rotation & Revocation:**
  - `rotate_anonymous_session(anon_session, response)` replaces `token_hash` with a fresh 256-bit secret hash, immediately invalidating any prior cookie.
  - `revoke_anonymous_session(anon_session, response)` marks `is_revoked=True` and deletes the cookie.

## 4. Ownership Separation Rules
- **Authenticated Users (`request.user.is_authenticated`):**
  - `check_history_ownership` and `check_card_ownership` ONLY allow `is_admin` or `record.user_id == request.user.id`.
  - Authenticated users NEVER fall back to anonymous session ownership, even if they send an `abarenergy_anon_session` cookie or `X-Session-ID` header.
- **Anonymous Users:**
  - Only access records where `user_id is None` and `session_id == str(valid_anon_session.id)`.
