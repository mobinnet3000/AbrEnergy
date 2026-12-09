# Implementation Details — Phase 22.3

## Modified Files
1. `abr-energy-frontend/src/components/calculator/isometric/IsometricApplianceSvgs.tsx`
   - Added deterministic isometric projection helpers `iso(u, v, z)` (slope `0.5625` matching the building foundation) and `pts(coords)`.
   - Added reusable `IsoBox` (top, front-left, front-right faces with consistent top-left illumination) and `ContactShadow` primitives.
   - Rebuilt all 12 isometric SVG components (`IsometricLamp`, `IsometricRefrigerator`, `IsometricTV`, `IsometricAirConditioner`, `IsometricCooler`, `IsometricComputer`, `IsometricKettle`, `IsometricMicrowave`, `IsometricWaterPump`, `IsometricWashingMachine`, `IsometricFan`, `IsometricGeneric`).
   - Added variant-aware geometry for Refrigerator (Chest Freezer, Side-by-Side, Mini, Combo), TV (32"/43"/55"), and Computer (Desktop, Laptop, Modem/Router).
   - Refined `ApplianceBadge` to remain hidden (`opacity={0}`) at rest and appear smoothly on hover, selection, or inactive state (`خاموش`), keeping DOM/test compatibility while eliminating visual clutter.
   - Preserved `data-appliance-icon`, `data-testid="ac-breeze-waves"`, `role="button"`, `tabIndex={0}`, keyboard activation, and `motion-safe:` reduced-motion respect.

2. `abr-energy-frontend/src/components/calculator/isometric/IsometricBuilding.tsx`
   - Added cohesive material gradients in `<defs>` (`lamp-shade-grad`, `iso-steel-front`, `iso-steel-sheen`, `iso-white-front`, `iso-wood-top`, `iso-wood-front`, `iso-wood-side`, `iso-drum-glass`).
   - Fixed the Living Room (West quadrant) and Kitchen (East quadrant) floor polygons, wood-plank / tile-grid lines, and North-West / North-East back walls with architectural windows so appliances sit flush on the floor plane.
   - Calibrated `ZONE_ANCHORS` slot coordinates (`living`, `kitchen`, `climate`, `utility`) to prevent wall clipping, rooftop overlap, or inter-appliance collisions.
   - Replaced flat 2D selection ellipses with an isometric diamond highlight (`0,-16 28,0 0,16 -28,0`).
   - Updated the tooltip close (`X`) button to also invoke `onSelectAppliance?.('')` so mobile users can dismiss the inspection card even when `activeApplianceId` is controlled by `calculator/page.tsx`.

## New Test Files
- `abr-energy-frontend/src/__tests__/calculator/phase-22-3-isometric-appliances.test.tsx`
- `abr-energy-frontend/e2e/phase-22-3-isometric-visuals.spec.ts`

## Non-Modified Areas (Verified Untouched)
- Solar calculation formulas, battery sizing, PSH zones, city data, calculation APIs, and authentication/session security were not modified.
