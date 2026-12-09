# Phase 20.7 — Implementation Details (UX, Gamification & Dashboard)

## 1. Audited Components & Flows
- Calculator 11-step flow: `abr-energy-frontend/src/app/[locale]/(public)/calculator/page.tsx`
- Gamification Engine (Backend): `AbrEnergy/apps/calculator/gamification.py`
- Gamification Panel (Frontend): `abr-energy-frontend/src/components/calculator/GamificationPanel.tsx`
- Admin Achievements UI: `abr-energy-frontend/src/app/[locale]/admin/achievements/page.tsx`
- Energy Card Modal & Public View:
  - `abr-energy-frontend/src/components/calculator/EnergyCardModal.tsx` (verified `key={activeCard?.id}` reset in `dashboard/calculations/page.tsx`)
  - `abr-energy-frontend/src/app/[locale]/(public)/energy-card/[token]/page.tsx`
- User Dashboard & History:
  - `abr-energy-frontend/src/app/[locale]/dashboard/page.tsx`
  - `abr-energy-frontend/src/app/[locale]/dashboard/calculations/page.tsx`

## 2. Changes Applied
1. **User Dashboard Total Saved Calculations KPI (`abr-energy-frontend/src/app/[locale]/dashboard/page.tsx`)**:
   - Line 125 changed from `value={calculations.length}` to `value={historyQuery.data?.count ?? calculations.length}` so paginated DRF responses display the true total count rather than capping at page size (20).

## 3. Verified Existing Behavior (No Re-implementation)
- `invalidateResult()` stale-result invalidation on input mutations.
- 4-zone PSH boundaries and approved palette (`#2EC4B6`, `#3AB6FF`, `#FF006E`, `#FB5607`).
- Arabic fallback policy (official Latin zone names preserved; Persian city fallback when no verified Arabic translation exists).
- Idempotent achievement unlocking with `select_for_update()` and SHA-256 config signature anti-farming.
- Environmental metrics (`CO2`, trees) intentionally disabled (`environmental.py`).
