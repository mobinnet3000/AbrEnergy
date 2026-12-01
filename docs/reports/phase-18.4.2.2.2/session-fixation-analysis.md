# Phase 18.4.2.2.2 — Session Fixation Analysis

## 1. Threat Model
- An attacker could plant or pre-populate an anonymous session (`abarenergy_anon_session` or Django `sessionid`) prior to a victim logging in or registering, or a stale anonymous session could remain active across an authentication boundary.

## 2. Session-Transition Design
Implemented `_cleanup_pre_auth_sessions(request, response)` in `AbrEnergy/apps/users/api/v1/views/auth.py`, invoked on **both** successful `CustomTokenObtainPairView.post()` (`200 OK`) and successful `RegisterView.create()` (`201 CREATED`):

1. **Server-Side Revocation of Pre-Existing `AnonymousSession`:**
   - If `abarenergy_anon_session` is present in `request.COOKIES`, `get_valid_anonymous_session(request, enforce_csrf_on_unsafe=False)` resolves the active `AnonymousSession`.
   - If valid, `revoke_anonymous_session(anon_session, response)` marks `is_revoked = True`, sets `revoked_at`, and deletes the `abarenergy_anon_session` cookie.
   - If invalid/expired/tampered, `clear_anonymous_session_cookie(response)` still deletes the cookie.
2. **Django `SessionMiddleware` Flush:**
   - If `request.session.session_key` exists, `request.session.flush()` deletes the old server-side Django session and rotates the session key.
3. **Strict Identity Separation (No Silent Merge):**
   - Anonymous `CalculationHistory` and `EnergyCard` records are **not** silently merged into the newly authenticated user's account.
   - `get_valid_anonymous_session()` returns `None` for authenticated users, and `check_history_ownership()` / `check_card_ownership()` never fall back to anonymous session ownership for authenticated users.
   - A previously issued anonymous cookie cannot access the authenticated user's private records and cannot be reused after login/registration because the server-side `AnonymousSession` is revoked.
