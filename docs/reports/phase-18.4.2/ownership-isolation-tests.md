# Phase 18.4.2 — Explicit Ownership Isolation Tests (AUD-02)

## 1. Matrix Coverage
Added `TestPhase1842OwnershipIsolationMatrix` in `AbrEnergy/apps/calculator/tests/test_phase18_4_2_hardening_and_isolation.py` covering all 4 principal combinations:
- **Anonymous A → Anonymous B** (`anon-anon`, both holding distinct valid `HttpOnly` `abarenergy_anon_session` cookies)
- **Anonymous A → User B** (`anon-user`)
- **User A → Anonymous B** (`user-anon`)
- **User A → User B** (`user-user`)

## 2. Endpoints & Verified API Contracts

| Endpoint | Method | Intended Contract for Non-Owner | Verified Result |
|---|---|---|---|
| `/api/v1/calculator/history/` | `GET` | `401` for anonymous; `200` filtered to requester's own records for authenticated user (never includes victim `history_id`) | **PASS** (all 4 cases) |
| `/api/v1/calculator/pdf/` (`history_id`) | `POST` | `404` (`check_history_ownership` returns `False`) | **PASS** (all 4 cases) |
| `/api/v1/calculator/cards/` (`history_id`) | `POST` | `403` (`_check_history_ownership` returns `False`) | **PASS** (all 4 cases) |
| `/api/v1/calculator/cards/<pk>/` | `GET` | `403` (`_check_card_ownership` returns `False`) | **PASS** (all 4 cases) |
| `/api/v1/calculator/cards/<pk>/` | `DELETE` | `403` and target `EnergyCard` remains in DB | **PASS** (all 4 cases) |
| `/api/v1/calculator/cards/<pk>/download/` | `POST` | `403` | **PASS** (all 4 cases) |
| `/api/v1/calculator/cards/<pk>/publish/` | `POST` | `403` | **PASS** (all 4 cases) |
| `/api/v1/calculator/cards/<pk>/revoke/` | `POST` | `403` | **PASS** (all 4 cases) |
| `/api/v1/calculator/cards/<pk>/regenerate-token/` | `POST` | `403` | **PASS** (all 4 cases) |
| `/api/v1/calculator/gamification/progress/` | `GET` | `200` with requester's own isolated progress (`energy_card_created == False`, `energy_card_shared == False`; `total_points == 0` for fresh user) | **PASS** (all 4 cases) |
| `/api/v1/calculator/admin/achievements/` | `GET` | `401` for anonymous; `403` for non-admin customer | **PASS** |
| `/api/v1/calculator/cards/public/<token>/` | `GET` | `200` with valid public token; excludes `phone_number`, `user`, `session_id`, `phone_consent`, `sharing_consent` | **PASS** (all 4 cases) |
