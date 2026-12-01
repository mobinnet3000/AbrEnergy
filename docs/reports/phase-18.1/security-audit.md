# Phase 18.1 Security & Sharing Integrity Audit

## 1. Share Token Generation & At-Rest Storage
- **Entropy**: `generate_share_token()` uses `secrets.token_urlsafe(32)` (256 bits of cryptographic entropy).
- **Remediation (Hashed Token Storage)**:
  - Previously, `EnergyCardShareToken.token` stored the raw share token in plaintext in PostgreSQL, and `EnergyCardOwnerSerializer.active_share_token` returned it on every owner `GET`.
  - **Fixed in Phase 18.1**:
    - `EnergyCardShareToken` now stores **only** `token_hash` (`SHA-256` hex digest, 64 chars, `unique=True, db_index=True`).
    - Migration `0008_energycardsharetoken_token_hash.py` hashes any existing tokens and drops the plaintext `token` column.
    - The raw `share_token` is returned **only** in the `POST /publish/` and `POST /regenerate-token/` responses to the verified owner.
    - `EnergyCardOwnerSerializer` exposes `has_active_share_token: bool` instead of the raw token.
    - `public_energy_card_detail` hashes the incoming URL token (`hash_share_token(token)`) and queries `token_hash`.

## 2. Token Regeneration & Revocation
- **Regeneration** (`POST /api/v1/calculator/cards/<id>/regenerate-token/`): Atomically sets `is_active=False, revoked_at=now` on all prior active tokens and creates a new `EnergyCardShareToken`. Old links immediately return `404`.
- **Revocation** (`POST /api/v1/calculator/cards/<id>/revoke/`): Atomically sets `is_active=False, revoked_at=now` on all active tokens and `card.is_public=False`. Public access immediately returns `404`.

## 3. Anonymous Session (`X-Session-ID`) Threat Model & Hardening
- **Frontend Generation (`abr-energy-frontend/src/api/axios.ts`)**: Uses `crypto.randomUUID()` (122 bits), with fallback upgraded from `Math.random()` to `crypto.getRandomValues(new Uint8Array(16))`.
- **Server Validation (`AbrEnergy/apps/calculator/api/v1/views/energy_card.py` & `calculator.py`)**:
  - `_get_session_id` now enforces `^[A-Za-z0-9_-]{16,128}$`. Short/low-entropy values (e.g., `"weak"`, `"123"`) are rejected (treated as empty) so they cannot claim ownership.
- **Residual Architectural Limitations (Documented)**:
  - `X-Session-ID` is a client-supplied header persisted in `localStorage`. If an attacker gains XSS execution on the origin or physical access to the browser profile, they can read `abarenergy_session_id` and impersonate that anonymous session.
  - Mitigation beyond Phase 18.1 (requires product/infra decision): issue an `HttpOnly`, `SameSite=Lax`, server-signed anonymous session cookie instead of `localStorage` + `X-Session-ID`.

## 4. Card Ownership & Negative Access Control
- `_check_history_ownership` and `_check_card_ownership` enforce:
  - Authenticated users can only access records where `user_id == request.user.id` (or `is_admin`).
  - Anonymous users can only access records where `user_id is None` AND `session_id == validated_X_Session_ID`.
- Verified via negative tests in both pytest (`TestPhase181SecurityHardening`) and Playwright (`other-attacker-session-123456` receiving `403` on `GET` and `POST /revoke/`).

## 5. Rate Limiting & Cache Backend Verification
- **Cleanup**: Removed duplicated `CardPublicAnonRateThrottle` and `CardActionAnonRateThrottle` definitions in `AbrEnergy/apps/core/throttles.py`.
- **Coverage**: Added `@throttle_classes([CardActionAnonRateThrottle])` to `revoke_energy_card` and `regenerate_energy_card_token` (previously only `create`, `publish`, and `download` had it).
- **Cache Behavior**:
  - `production.py` configures `django.core.cache.backends.redis.RedisCache` (shared across workers).
  - `base.py` / `test.py` default to `LocMemCache` (per-process).
  - Verified in pytest (`test_public_endpoint_rate_limiting_enforced`) with `card_public_anon = 60/minute` that requests 1–60 return `404` and requests 61–62 return `429 Too Many Requests`.

## 6. Public Response Allowlist & Privacy
- `PublicEnergyCardSerializer` exposes only non-sensitive engineering summary fields (`display_name`, `city`, `province`, panel/battery/consumption specs, `calculated_at`, `unlocked_achievements`, `environmental_metrics: { available: false }`).
- Explicitly excluded: `id`, `user`, `session_id`, `calculation`, `phone_number`, `email`, and `appliances`.

## 7. Gamification Achievement Semantics
- Updated `energy_card_shared` title to **«انتشار کارت عمومی» / "Public Card Publisher"** with an honest description stating it is awarded upon publishing the Energy Card with explicit consent and activating a public link (not off-site social share tracking).
- Verified idempotency and server-side anti-tampering (client-supplied `unlocked_achievement_codes` in `/calculate/` are ignored).
