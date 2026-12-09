# Phase 22 — UI/UX Audit & Implementation Plan

## 1. Current Architecture Summary
- **Public Calculator Page:** `abr-energy-frontend/src/app/[locale]/(public)/calculator/page.tsx` (1,759 lines) combines:
  - Engineering notice banner with raw formulas (`P = E / (PSH × 0.76)`, `B = (1.25 × E × D) / V`)
  - Isometric Building SVG (`IsometricBuilding.tsx`) + `LiveEnergySummary.tsx`
  - Quick Compare 5-scenario bar with verbose subtitles and "server-verified" badge
  - Full `ApplianceCatalogGrid.tsx` (all cards expanded) + `SelectedAppliancesList.tsx` + inline raw wattage quick-add
  - Solar & Battery parameter cards including Reference Solar Panel selector (`AE-620M`, `620W`) and formula boxes
  - Inline Results panel on the same page with "rounded up" (`رو به بالا گرد شده`) text, step-by-step internal formula breakdowns, and engineering boundary notices
  - `GamificationPanel.tsx` embedded at the bottom of the calculator page
- **Backend Calculator APIs:** `AbrEnergy/apps/calculator/api/v1/views/calculator.py` & `energy_card.py`:
  - `POST /api/v1/calculator/calculate/` (`solar_calculate`)
  - `POST /api/v1/calculator/pdf/` (`export_calculation_pdf`)
  - `GET /api/v1/calculator/history/` (`CalculationHistoryView`, paginated list only — no single-item detail endpoint)
  - `POST /api/v1/calculator/cards/`, `publish/`, `revoke/`, `download/`, `public/<token>/`
  - `GET /api/v1/calculator/gamification/progress/`
- **Consultation / Inquiry:** `POST /api/v1/inquiries/` (`ProjectInquiryCreateView` in `apps/contacts/`)
- **Notifications:** `apps/notifications/` (`Notification` model + `create_notification()` service + `/dashboard/notifications`)
- **Environmental:** `apps/calculator/environmental.py` (`EnvironmentalFactor` model; currently `UNAVAILABLE` when no `VERIFIED` DB row exists)

## 2. Key UX Problems Identified
1. **Cognitive overload & engineering leakage:** Non-engineer users see raw formulas, derating coefficients (`0.76`, `1.25`), internal panel model codes (`AE-620M`), and defensive "server-verified" badges.
2. **Cluttered appliance selection:** All catalog appliances render simultaneously with large cards; lacks collapsible/accordion category grouping for fast scanning.
3. **Combined input + result page:** Results appear inline on the same long page, cannot be refreshed/bookmarked independently via URL, and mix input editing with output actions.
4. **Gamification misplaced:** Level/points/achievements clutter the calculator instead of living in the User Account (`/dashboard`).
5. **Environmental impact unavailable:** No documented default grid/tree factors active for the public calculator/results experience.

## 3. Implementation Plan
1. **Backend (Non-breaking, no migrations):**
   - Add `GET /api/v1/calculator/history/<uuid:pk>/` (`CalculationHistoryDetailView`) enforcing `check_history_ownership` so `/[locale]/calculator/results/[id]` is refresh-safe for both authenticated and anonymous session users.
   - Add documented environmental impact calculation in `environmental.py` (`get_documented_environmental_impact`) using Ember/OWID 2025 Iran grid factor (`0.65953 kg CO2e/kWh`) and US EPA urban tree equivalent (`0.060 metric ton CO2/urban tree/year`), preserving existing `EnvironmentalFactor` tests.
   - Add level-up detection in `gamification.py` (`level_up` metadata) and deduplicated `Notification` creation via `apps.notifications.services.create_notification` for authenticated users.
2. **Calculator Input Redesign (`/[locale]/calculator`):**
   - Remove all formulas, coefficients, panel selector (`AE-620M`), defensive notices, and `GamificationPanel`.
   - Structure into 3 clear steps: (1) Project Location (Province/City), (2) Electrical Appliances (search + collapsible category accordions + compact selected load table + custom appliance dialog), (3) Essential System Settings (Battery Type + Autonomy Days).
   - Keep compact Quick Compare (`مقایسه سریع` / `Quick Compare` / `مقارنة سريعة`).
   - Upgrade `IsometricBuilding.tsx` with architectural depth, solar mounting rails, warm lighting, and energy flow connectors.
   - On Calculate (`save_history: true`), redirect to `/[locale]/calculator/results/[id]`.
3. **Independent Results Page (`/[locale]/calculator/results/[id]`):**
   - Clean KPI hierarchy (Capacity, Panel Count without "rounded up", Battery Capacity, Daily Consumption).
   - Documented Environmental Impact card with transparent methodology & source note.
   - Real actions: PDF Preview & Download, Energy Card Preview & Share, Request Consultation (wired to `/api/v1/inquiries/`), Edit Inputs (`/[locale]/calculator?edit=[id]`), Recalculate.
4. **Account Dashboard (`/dashboard`):**
   - Move `GamificationPanel` (level, points, progress, achievements) to `/dashboard`.
   - Enhance `/dashboard/calculations` with direct links to `/[locale]/calculator/results/[id]`, PDF download, and Energy Card preview/download.
   - Show non-intrusive level-up toast/notification in `fa`/`en`/`ar`.
