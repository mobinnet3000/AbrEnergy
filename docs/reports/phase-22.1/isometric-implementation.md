# Phase 22.1 — Isometric Implementation Report

**Files Modified / Created:**
- `abr-energy-frontend/src/components/calculator/isometric/IsometricBuilding.tsx`
- `abr-energy-frontend/src/components/calculator/isometric/IsometricApplianceSvgs.tsx`
- `abr-energy-frontend/src/components/calculator/isometric/applianceRepresentation.ts`
- `abr-energy-frontend/src/components/calculator/types.ts`
- `abr-energy-frontend/locales/{fa,en,ar}.json`

## Key Enhancements
1. **Architectural Depth & Details:**
   - Added ambient ground shadow, chamfered foundation rim, Living Room plank perspective lines, Kitchen tile grid, architectural windows with day/night sky gradients (`window-glass-grad`), 3D central partition wall, and dedicated Climate & Utility floor pads.
   - Upgraded rooftop with inner parapet trim, aluminum mounting rail shadows under each PV panel, monocrystalline cell grid pattern, and diagonal glass specular highlights.
   - Preserved `MAX_ROOF_VISUAL_PANELS = 12` and `data-testid="rooftop-solar-panel"` bound strictly to `panelCount` from the engineering engine (no fake model or rated wattage text).
2. **4-Mode View Switcher (`data-testid="isometric-view-switcher"`):**
   - `overview` (`0 0 1000 680`): Full building & rooftop
   - `closeup` (`95 65 810 550`): Tighter architectural framing
   - `rooftop` (`215 25 570 360`): Rooftop PV array & inverter detail
   - `interior` (`140 155 720 485`): Interior rooms & zones with translucent rooftop (`opacity-20`)
   - Switching views preserves 100% of appliance state and never triggers any calculation request.
3. **Qualitative Energy Conduits & Reduced Motion:**
   - Conduits route from the rooftop inverter to each active zone (`living`, `kitchen`, `climate`, `utility`) without fake quantitative numbers.
   - `usePrefersReducedMotion()` omits SVG `<animate>` elements and `motion-safe:animate-pulse` respects OS reduced-motion preferences.
4. **Expanded Appliance SVGs:**
   - Added `IsometricWashingMachine` (`washing_machine`, `utility` zone) and `IsometricFan` (`fan`, `climate` zone), and added `data-appliance-icon` attributes on all rendered representations.
