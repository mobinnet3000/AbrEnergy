# Phase 28 — Results UI & Non-PDF Outputs Report

## 1. Results Page Redesign (`src/app/[locale]/(public)/calculator/results/[id]/page.tsx`)
Structured in the exact Scope B.4 hierarchy:
1. **Context & Summary KPIs**: Location, battery chemistry, autonomy days, and 3 clean KPI cards (Recommended Solar Array Capacity `kW`, Battery Bank `Ah` / `kWh`, Daily Consumption `kWh`). Panel count text and raw PSH are omitted.
2. **Selected Equipment**: Clean list of user-selected appliances with quantity, usage hours, and wattage.
3. **PSH Zone Classification**: Displays `psh_zone` badge, color indicator, and public description (`Ray / پرتو`, `Flare / شعله`, `Taban / تابان`, `Khorshidi / خورشیدی`) without raw PSH numbers.
4. **Isometric Building & Rooftop Solar Panels**: Dynamically loaded `IsometricBuilding` (`readOnly`) restored from `record.appliances` and bucketed to 2/4/8/12 rooftop panels at ~30° tilt.
5. **Actions & Documented Environmental Impact**: Download PDF, Preview/Share Energy Card, Request Consultation, Edit Inputs, Recalculate, and Ember/OWID + US EPA environmental estimate.

## 2. Calculation History Detail (`src/app/[locale]/dashboard/calculations/page.tsx`)
- Updated to display `psh_zone` instead of raw `irradiation` (PSH) and omit `panel_count` text, keeping public/user-facing outputs consistent across all screens.
