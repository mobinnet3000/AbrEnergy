# Phase 18.4.2.2.1 — Anonymous Session & Ownership Acceptance Audit

**Audit Type:** Independent Read-Only Security Acceptance Audit  
**Inspected Files:**
- `AbrEnergy/apps/calculator/session.py`
- `AbrEnergy/apps/calculator/models.py` (`AnonymousSession`, `CalculationHistory`, `EnergyCard`)
- `AbrEnergy/apps/calculator/api/v1/views/calculator.py`
- `AbrEnergy/apps/calculator/api/v1/views/energy_card.py`
- `abr-energy-frontend/src/api/axios.ts`

---

## 1. Cryptographic & Storage Controls (`session.py`, `models.py`)

| Control | Implementation Observed | Status |
|---|---|---|
| **Token Generation** | `secrets.token_urlsafe(32)` in `create_anonymous_session()` & `rotate_anonymous_session()` | **PASS** |
| **Hash-Only DB Storage** | `AnonymousSession.token_hash` stores `hashlib.sha256(raw_secret.encode("utf-8")).hexdigest()` (`max_length=64, unique=True`) | **PASS** |
| **Signed HttpOnly Cookie** | `django.core.signing.dumps({"sid": str(session_id), "tok": raw_secret}, salt="abarenergy.anon_session.v1")` stored in `abarenergy_anon_session` (`HttpOnly=True`, `Secure=not DEBUG`, `SameSite="Lax"`, `Path="/api/v1/"`) | **PASS** |
| **Expiration** | `ANON_SESSION_TTL_DAYS` (default `30` days); checked via `signing.loads(..., max_age=ttl)` AND DB `expires_at__gt=timezone.now()` | **PASS** |
| **Revocation** | `revoke_anonymous_session()` sets `is_revoked=True`, `revoked_at=now`, and clears cookie; DB query filters `is_revoked=False` | **PASS** |
| **Rotation** | `rotate_anonymous_session()` generates new `raw_secret`, updates `token_hash`, `rotated_at`, `expires_at`, and re-issues signed cookie | **PASS** |
| **Constant-Time Comparison** | `hmac.compare_digest(anon_session.token_hash, expected_hash)` | **PASS** |

---

## 2. Ownership Isolation & Anti-Spoofing

- **No Client-Generated Session Ownership:** `X-Session-ID` is never read anywhere in `session.py`, `calculator.py`, or `energy_card.py`. Additionally, `abr-energy-frontend/src/api/axios.ts` actively deletes any legacy `localStorage.getItem('abarenergy_session_id')`.
- **No Auth-to-Anon Identity Confusion:**
  - `get_valid_anonymous_session()` and `get_or_create_anonymous_session()` immediately return `None` when `request.user.is_authenticated` is `True`.
  - `check_history_ownership()` and `check_card_ownership()` check `user_id == request.user.id` (or `is_admin`) for authenticated callers and **never** fall back to `session_id`.
  - For anonymous callers, ownership requires `hist.user_id is None and hist.session_id == sid` (where `sid` comes strictly from the verified `AnonymousSession` cookie).
- **CSRF on Unsafe Anonymous Requests:** `get_valid_anonymous_session()` calls `enforce_csrf(request)` on all unsafe HTTP methods when `abarenergy_anon_session` is present.
- **Preservation of Historical Data & Public Energy Cards:**
  - `CalculationHistory` and `EnergyCard` preserve `session_id` / `user` separation; public Energy Card links (`/api/v1/calculator/cards/public/<token>/`) use `EnergyCardShareToken` (`token_hash`, `is_active`, `card__is_public`, `card__sharing_consent`) and remain accessible without exposing PII.
