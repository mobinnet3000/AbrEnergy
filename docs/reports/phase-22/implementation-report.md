# Phase 22 — Implementation Report

## Backend Changes (No Migrations Added)
1. `AbrEnergy/apps/calculator/environmental.py`
   - Added single-source-of-truth `DOCUMENTED_GRID_FACTOR_CONFIG` (Iran 2025, `0.65953 kg CO2e/kWh`, Ember/OWID) and `DOCUMENTED_TREE_FACTOR_CONFIG` (`0.060 metric ton CO2 / urban tree / year`, US EPA).
   - Added `get_documented_environmental_impact(daily_consumption_kwh)` while preserving `get_environmental_metrics()` for Phase 18.3 tests.
2. `AbrEnergy/apps/calculator/gamification.py`
   - Added `handle_level_up_notification()` to detect level-up transitions and create deduplicated `Notification` records (`/dashboard?level=<N>`) for authenticated users.
3. `AbrEnergy/apps/calculator/api/v1/serializers/calculator.py`
   - Added `CalculationHistoryDetailSerializer` with `calculation_details` and `environmental_impact`.
4. `AbrEnergy/apps/calculator/api/v1/views/calculator.py` & `urls/__init__.py`
   - Attached `environmental_impact` and `gamification.level_up` to `solar_calculate` response.
   - Added `GET /api/v1/calculator/history/<uuid:pk>/` (`calculation_history_detail`) enforcing `check_history_ownership`.
5. `AbrEnergy/apps/calculator/tests/test_phase22_ux_and_env.py`
   - Added 4 unit/API tests covering environmental impact calculation, history detail ownership isolation, and deduplicated level-up notifications.

## Frontend Changes
1. `abr-energy-frontend/src/app/[locale]/(public)/calculator/page.tsx`
   - Redesigned into a clean 3-step form: (1) Project Location, (2) Electrical Appliances, (3) Essential System Settings.
   - Removed engineering notice banner, raw formulas (`P = E / (PSH × 0.76)`, `B = (1.25 × E × D) / V`), reference panel selector (`AE-620M`, `620W`), inline results, and `GamificationPanel`.
   - Compacted Quick Compare (`مقایسه سریع` / `Quick Compare` / `مقارنة سريعة`) to load presets without forcing immediate redirect.
   - Added inline validation errors, `?edit=<id>` input restoration, level-up toast notification, and redirect to `/[locale]/calculator/results/[id]`.
2. `abr-energy-frontend/src/components/calculator/ApplianceCatalogGrid.tsx`
   - Upgraded from an expanded wall of cards to search + collapsible category accordions (`aria-expanded`) with compact rows.
3. `abr-energy-frontend/src/components/calculator/isometric/IsometricBuilding.tsx`
   - Added roof thickness rim, architectural drop shadow, animated energy-flow conduits when appliances are active, and removed `620W` panel wattage from the rooftop badge.
4. `abr-energy-frontend/src/app/[locale]/(public)/calculator/results/[id]/page.tsx`
   - Created independent, refresh-safe Results page backed by `GET /api/v1/calculator/history/<id>/`.
5. `abr-energy-frontend/src/app/[locale]/dashboard/page.tsx` & `dashboard/calculations/page.tsx`
   - Moved `GamificationPanel` to `/dashboard` and added direct links to `/[locale]/calculator/results/[id]` in calculation history.
6. `abr-energy-frontend/locales/{fa,en,ar}.json`
   - Added localized Phase 22 keys across Persian, English, and Arabic.
