# Phase 20.6 — Privacy & Ownership Validation

- **Calculation & Energy Card Ownership:** Enforced server-side via `apps/calculator/session.py` (`check_history_ownership`, `check_card_ownership`) for both authenticated users (`user`) and anonymous sessions (`session_id` HMAC-signed cookie). Cross-user/cross-session access returns `403 Forbidden`.
- **Share Token Security:** `EnergyCardShareToken` stores SHA-256 hashed tokens (`hash_share_token`), supports publish/revoke/regenerate, and rejects invalid/revoked tokens.
- **Public Exposure:** `PublicEnergyCardSerializer` omits `phone_number`, `phone_verified`, consents, and internal IDs.
- **Private PNG Download:** Does not require a phone number (verified in `test_phase18_3_security_privacy_env.py` and `test_phase18_4_2_hardening_and_isolation.py`).
