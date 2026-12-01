# Scope C — Customer Calculation History Report

## Problem Resolved
`/dashboard/calculations` (and recent summary cards on `/dashboard`) previously rendered misleading `$0.00` USD (`estimated_cost`) and `0 yrs` (`roi_years`) placeholders while omitting saved PV sizing, panel count, PSH, battery bank specs, saved appliance snapshots, PDF export, and Energy Card access.

## Backend Changes
- Extended `CalculationHistoryListSerializer` (`AbrEnergy/apps/calculator/api/v1/serializers/calculator.py`) with persisted fields:
  - `daily_consumption_wh`, `irradiation`, `battery_type`, `nominal_voltage_v`
  - `actual_array_capacity_kw`, `actual_array_capacity_w`, `panel_count`, `panel_model_name`, `panel_rated_power_w`
  - `battery_energy_kwh`, `autonomy_days`
  - `appliances` (historical JSON snapshot persisted on `CalculationHistory`; never reconstructed from current catalog)
  - `has_pdf` (boolean indicating PDF export availability via existing endpoint)
  - `energy_card` (`{ id, is_public, display_name }` when an `EnergyCard` is linked, else `null`)
- Updated `CalculationHistoryView.get_queryset()` and `AdminCalculationHistoryView.queryset` (`views/calculator.py`) to `prefetch_related("energy_cards")` and preserve authentication requirements (`IsAuthenticated`).

## Frontend Changes
- Extended `CalculationHistory` interface in `abr-energy-frontend/src/types/index.ts`.
- Rebuilt `src/app/[locale]/dashboard/calculations/page.tsx`:
  - Removed `$0.00` currency formatting and zero ROI columns/KPIs; added real PV array capacity KPI (`avg_pv_capacity`), panel count (`panel_count`), PV capacity (`kW`), battery capacity (`Ah`), date, and localized system types.
  - Added server-driven pagination (`page` param, `PAGE_SIZE = 20`) and retryable error state.
  - Enhanced detail modal with PSH, autonomy days, panel model, battery chemistry/voltage/kWh, historical appliance snapshot list (with honest empty state for older snapshots), honest `financial_unavailable_note`, PDF download (`POST /calculator/pdf/` with `{ history_id, lang: locale }`), and Energy Card modal create/open actions.
- Updated `src/app/[locale]/dashboard/page.tsx` so zero `roi_years` values display `avg_pv_capacity` or `'—'` instead of `0 yrs`.

## Verification
- **Backend pytest (`TestCalculationHistorySnapshots194`)**: Verified unauthenticated access remains blocked (`401`/`403`) and authenticated history returns persisted solar, battery, PSH, appliance snapshots, and linked Energy Card metadata.
- **Frontend Vitest (`calculations-page.test.tsx`)**: Verified absence of `$0.00` and `0 yrs`, presence of persisted PV/panel/battery KPIs, detail modal appliance snapshot, unavailable financial notice, PDF trigger, and Energy Card creation.
- **Playwright E2E (`phase-19-4-calculator-e2e.spec.ts` Test 04)**: Executed live customer calculation and verified `/en/dashboard/calculations` (`07-customer-calculation-history.png`).
