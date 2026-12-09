# Security Audit — Batch 03 (Phase 20.8)

**Date:** 2026-12-02  
**Status:** `PASS — HARDENING APPLIED, OWNER POLICY DECISIONS DOCUMENTED`

## 1. RBAC Matrix Verification (Backend & Frontend)
| Role | Calculator Catalog (`/admin/appliances`, `/categories`, `/panels`, `/achievements`) | PSH Zoning (`/admin/zones`, `/provinces`, `/cities`) | Backend Permission | Frontend Helper |
|---|---|---|---|---|
| `super_admin` | Read + Write | Read + Write | `IsCalculatorCatalogAdmin` / `IsCalculatorAdmin` | `canManageCalculatorCatalog` / `canManageZoning` |
| `website_admin` | Read + Write | Read + Write | `IsCalculatorCatalogAdmin` / `IsCalculatorAdmin` | `canManageCalculatorCatalog` / `canManageZoning` |
| `engineer` | Read + Write | Read + Write | `IsCalculatorCatalogAdmin` / `IsCalculatorAdmin` | `canManageCalculatorCatalog` / `canManageZoning` |
| `product_manager` | **Read + Write** | **Denied (`403`)** | `IsCalculatorCatalogAdmin` only | `canManageCalculatorCatalog` = `true`, `canManageZoning` = `false` |
| `analyst` | **Read-Only (`GET` 200, `POST/PUT/PATCH/DELETE` 403)** | **Read-Only** | `SAFE_METHODS` only | Read-only UI (`isReadOnlyAnalyst`) |
| `customer` / anonymous | **Denied (`403` / `401`)** | **Denied (`403` / `401`)** | Rejected | Admin shell denied |

## 2. Session & Ownership Security
- Legacy `X-Session-ID` header is **never** trusted (`AbrEnergy/apps/calculator/session.py`).
- Anonymous sessions use server-side `AnonymousSession` (SHA-256 `token_hash`, expiration, revocation) + Django-signed `HttpOnly` cookie `abarenergy_anon_session` + CSRF enforcement on unsafe methods.
- Authenticated users never fall back to anonymous session ownership.
- `abr-energy-frontend/src/api/axios.ts` removes any legacy `abarenergy_session_id` key from `localStorage`.

## 3. Energy Card & Public Sharing
- `EnergyCardShareToken` stores SHA-256 hash (`hash_share_token`).
- `PublicEnergyCardSerializer` omits PII (`phone_number`, consents, internal IDs).
- Private PNG download works without requiring a phone number.
- Rate limiting via `CardPublic*`, `CardAction*`, and `CardRead*` throttles in `apps/core/throttles.py`.

## 4. Hardening Applied in Batch 03
- `AbrEnergy/apps/calculator/api/v1/views/catalog.py`: Wrapped catalog `destroy` methods in `transaction.atomic()` and added child `variants` ID check in `AdminApplianceDetailView.destroy`.
- Added explicit RBAC & variant-deletion tests in `test_phase20_4_catalog_admin.py` and `admin-permissions.test.ts`.

## 5. Migration Safety (`RG-02` — Not Executed)
- `users.0003_user_token_version`: Additive `PositiveIntegerField(default=1)`.
- `calculator.0011_phase19_analytics_indexes`: Index-only (5 indexes).
- `calculator.0012_phase19_7_catalog_multilingual_names`: Additive `CharField(blank=True, default='')` (5 columns).
- All 3 are non-destructive and reversible, deferred to release (`RG-02`).

## 6. Owner Decisions Required (Not Invented)
- Data retention window & automated cleanup schedule.
- Account deletion workflow & grace period.
- Public Energy Card share token expiration/TTL policy (if any).
