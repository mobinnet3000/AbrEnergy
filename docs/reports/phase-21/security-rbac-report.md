# Phase 21 — Security & RBAC Audit Report

## 1. Verified Controls (Code Inspection + Executed Tests)
1. **Anonymous Session Ownership (`AbrEnergy/apps/calculator/session.py`):**
   - Server-side `AnonymousSession` stores only SHA-256 `token_hash` with expiration and revocation state.
   - Delivered via Django-signed `HttpOnly`, `SameSite=Lax` cookie (`abarenergy_anon_session`).
   - Legacy client-supplied `X-Session-ID` headers are explicitly rejected/ignored for ownership (`test_weak_session_id_is_rejected_for_ownership` PASS).
   - Authenticated users and anonymous sessions are strictly separated.
2. **Energy Card Share-Token Hashing & Privacy (`apps/calculator/api/v1/views/energy_card.py`):**
   - Raw share tokens are hashed at rest via `hash_share_token` (`test_token_is_hashed_at_rest_and_not_exposed_on_owner_get` PASS).
   - `EnergyCardOwnerSerializer` does not expose raw `active_share_token`.
   - Private PNG download succeeds without mandatory phone number (`test_download_png_succeeds_without_phone_or_consent` PASS).
   - Public Energy Card serializer & PNG renderer exclude private PII (phone number, email, internal IDs).
   - Cross-user `revoke`, `regenerate`, `download` return `403 Forbidden` (`test_cross_user_cannot_revoke_regenerate_or_download` PASS).
3. **Throttling:**
   - Public card endpoint enforces `CardPublicAnonRateThrottle` (`429 Too Many Requests` after limit in `test_public_endpoint_rate_limiting_enforced` PASS).
4. **RBAC & Catalog Administration:**
   - Verified via `test_phase20_4_catalog_admin.py`, `test_phase12_27_rbac.py`, `test_phase12_28_rbac_comprehensive.py`, `test_phase12_37_security_rbac_remediation.py`, `test_phase18_4_security_auth_audit.py`, and frontend `admin-permissions.test.ts` — all PASS in full `pytest` (`653 passed`) and `vitest` (`875 passed`).
   - Verified live admin login + access to `/en/admin/zones`, `/en/admin/appliances`, `/en/admin/panels` in Playwright.

## 2. Verdict
**PASS**
