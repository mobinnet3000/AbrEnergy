# Phase 19.5 — RBAC Review (`product_manager`) (Scope D)

## 1. Observed Discrepancy
There is an active mismatch between frontend navigation/permission helpers and backend API permissions for the `product_manager` role:

- **Frontend (`abr-energy-frontend`):**
  - `src/lib/admin-permissions.ts` (`CALCULATOR_MANAGER_ROLES`, lines 94–99) includes `'product_manager'` alongside `'super_admin'`, `'website_admin'`, and `'engineer'`.
  - `src/config/navigation.ts` (lines 124–127) exposes `/admin/appliances`, `/admin/panels`, and `/admin/achievements` to `'product_manager'` (while `/admin/zones` is restricted to `['super_admin', 'website_admin', 'engineer']`).
- **Backend (`AbrEnergy`):**
  - `apps/calculator/api/v1/views/catalog.py` (`IsCalculatorAdmin`, lines 30–42) grants write/admin access **only** to `["super_admin", "website_admin", "engineer"]` (and read-only `SAFE_METHODS` to `"analyst"`).
  - `apps/calculator/api/v1/views/energy_card.py` (`AdminAchievementListCreateView`, `AdminAchievementDetailView`, `AdminEnvironmentalFactorListCreateView`, `AdminEnvironmentalFactorDetailView`) also enforces `IsCalculatorAdmin`.
  - `apps/users/api/v1/permissions.py` (`IsProductManager`, lines 49–61) is used for the e-commerce `products` / `categories` catalog (`super_admin`, `website_admin`, `content_manager`, `product_manager`), **not** the engineering calculator catalog.
- **Runtime Impact:** A `product_manager` user can open `/admin/appliances`, `/admin/panels`, and `/admin/achievements` in the admin sidebar, but all backend API requests to those endpoints fail with **`403 Forbidden`**.

## 2. Existing RBAC Documentation Check
Checked existing RBAC specifications in `docs/reports/phase-12.27/`, `docs/reports/phase-12.28/`, and `docs/reports/phase-14/`:
- No official policy document was found explicitly approving `product_manager` access to calculator engineering catalogs, solar panels, or gamification achievements.

## 3. Phase 19.5 Action & Status
- **Status:** **BLOCKED — Owner Decision Required**
- Per Phase 19.5 rules, no new permissions were granted to `product_manager` and no frontend role gates were altered without owner confirmation.
- **Decision Needed from Project Owner:**
  - **Option A (Restrict Frontend to Match Backend):** Remove `'product_manager'` from `CALCULATOR_MANAGER_ROLES` and `/admin/appliances`, `/admin/panels`, `/admin/achievements` in `navigation.ts` so `product_manager` manages only `products` & `categories`.
  - **Option B (Grant Backend Access):** Extend `IsCalculatorAdmin` (or create a dedicated `IsCalculatorCatalogManager` excluding `/admin/zones` and `/admin/environmental-factors`) to include `product_manager`.
