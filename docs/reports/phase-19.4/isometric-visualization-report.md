# Scope D — Dynamic Isometric Building Visualization Report

## Defects Addressed
1. **Static rooftop panels**: Replaced fixed 3 rooftop panel SVG shapes with dynamic projection `computeRooftopPanelPolygons(count)` inside `IsometricBuilding.tsx`:
   - Before calculation (`panelCount === null` or undefined): renders subtle dashed preview outline with `rooftop_preview_badge`.
   - When calculated with `0` panels: renders 0 rooftop panels.
   - When calculated with `1..N` panels: renders up to `12` proportional isometric solar modules within the rooftop diamond while always displaying the exact authoritative server `panelCount` and `panelRatedPowerW` in the pill badge.
2. **Inactive appliance animations**: Conditionally gated AC cool breeze waves (`data-testid="ac-breeze-waves"` inside `IsometricAirConditioner`), kettle steam, and indicator pulses behind `isActive !== false`. Turning off the AC removes all active animations immediately.
3. **Room label collisions**: Repositioned zone labels (`living` -> `(220,460)`, `kitchen` -> `(780,460)`, `utility` -> `(500,622)`) clear of appliance SVG centers.
4. **Keyboard accessibility & localization**: Added `handleSvgKeyDown` (`Enter`/`Space`), `tabIndex={0}`, `role="button"`, and localized `aria-label` across all SVG appliance components in `IsometricApplianceSvgs.tsx`, plus localized SVG headers, tooltips, and screen-reader table labels in `IsometricBuilding.tsx`. Added `whitespace-nowrap` to header controls/badges to prevent mobile text wrapping clipping.

## Verification
- **Vitest**: Verified `panelCount={0}`, `1`, and `15` (`12` polygons + `15 panels` badge), `IsometricAirConditioner` breeze waves absent when `isActive={false}` and present when `isActive={true}`, and keyboard `Enter`/`Space` selection (`phase-19-4-remediation.test.tsx`), alongside all Phase 15 and Phase 17 tests.
- **Playwright E2E (`phase-19-4-calculator-e2e.spec.ts` Test 01 & `phase-17-interactive-builder.spec.ts`)**: Verified live DOM SVG updates before calculation, after `with_ac` calculation, keyboard `Enter`, toggling AC inactive, and responsive rendering at `1440px`, `768px`, `390px`, and `360px`.
