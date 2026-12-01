# Phase 18.4 — Anonymous Session Migration Plan & Compatibility

## 1. Legacy `X-Session-ID` Ownership Problem
Prior to Phase 18.4, anonymous sessions were identified by a client-generated `abarenergy_session_id` stored in `localStorage` and sent via the `X-Session-ID` HTTP header.
Because `X-Session-ID` had no server-side secret, cryptographic signature, or proof-of-possession:
- Any client could send any `X-Session-ID` string matching `^[A-Za-z0-9_-]{16,128}$`.
- **Automatic migration by trusting `X-Session-ID` from the client is insecure**: an attacker who observed or guessed a legacy `session_id` could send it and claim ownership of another user's `CalculationHistory`, `EnergyCard`, or `UserProgress`.

## 2. Explicit Migration Policy (Zero Data Loss, Zero Insecure Ownership Transfer)
1. **No Insecure Claiming:** The backend **never** trusts `X-Session-ID` to grant access to or migrate ownership of legacy `CalculationHistory`, `EnergyCard`, `UserProgress`, or `UserAchievement` rows.
2. **Data Preservation:** All existing legacy records in PostgreSQL (`CalculationHistory`, `EnergyCard`, `UserProgress`, `UserAchievement`) remain completely intact in the database. No records are deleted or altered during migration.
3. **Public Share Links Preserved:** Existing `EnergyCardShareToken` links (`/energy-card/<token>`) continue to work normally because they authenticate via the unguessable SHA-256 `token_hash`, not `session_id`.
4. **Fresh Signed Cookie Issuance:** Anonymous users visiting after deployment without a valid `abarenergy_anon_session` cookie automatically receive a fresh, server-backed, signed `HttpOnly` cookie on their next calculation (`POST /api/v1/calculator/calculate/` or `POST /api/v1/calculator/off-grid/`).
5. **Frontend Cleanup:** `abr-energy-frontend/src/api/axios.ts` no longer generates `abarenergy_session_id` or sends `X-Session-ID`, and removes any legacy `abarenergy_session_id` key from `localStorage`.
6. **CORS Compatibility:** `x-session-id` remains in `CORS_ALLOW_HEADERS` in `base.py` so stale cached browser tabs do not fail CORS preflight during rollout, while the backend safely ignores the header.

## 3. Database Schema Migration
- **Migration:** `AbrEnergy/apps/calculator/migrations/0010_anonymoussession.py`
- **Operation:** `CreateModel(name='AnonymousSession')` with index on `(is_revoked, expires_at)`.
- **Verification:** `python manage.py migrate --settings=config.settings.dev` applied cleanly; `makemigrations --check --dry-run` reported `No changes detected`.

## 4. Documented Limitation for Legacy Anonymous Sessions
- Anonymous users who created private calculations or private Energy Cards *before* Phase 18.4 (under `X-Session-ID`) cannot access those private legacy records via the browser after upgrade, because there is no cryptographic proof of ownership for `localStorage` UUIDs. Their public share links remain active, and all data remains preserved in the database.
