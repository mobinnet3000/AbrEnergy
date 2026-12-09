# Visual Design Audit — Phase 22.3

## Baseline Diagnosis (Before)
Inspecting the Phase 22.1 screenshots (`02-fa-isometric-overview.png`, `04-fa-isometric-interior-detail.png`) revealed several visual defects:
1. **Escher/Inverted Room Walls**: Living room and kitchen room polygons were drawn as vertical parallelograms overlapping the floor plane, making appliances appear to sit on wall edges.
2. **Detached Shadows & Floating Appliances**: The refrigerator shadow was detached below the body, the lamp consisted of floating green cones, and the TV had a flat 2D rectangular pole and oversized cyan-bordered screen.
3. **Visual Clutter**: Heavy dark-green wattage pills (`80W`, `15W • 6x`, `150W`, `550W`) floated permanently above every appliance, overlapping adjacent badges.
4. **Inconsistent Outlines & Materials**: Thick `#38BDF8` / `#10B981` strokes and mismatched 2D circles (e.g. water pump gauge) broke the architectural miniature look.

## Architectural Isometric Direction (After)
1. **Unified 30° Isometric Projection**: Every appliance is constructed using `iso(u, v, z) = [u - v, (u + v) * 0.5625 - z]`, matching the building foundation slope (`320:180 = 0.5625`).
2. **Consistent Top-Left Lighting**: Top faces are brightest, front-left faces (`+v`) are medium-lit, and front-right faces (`+u`) carry soft architectural shading with `0.7px` hairline edge definition.
3. **Grounded Contact Shadows**: Every floor-standing appliance casts a soft `ContactShadow` directly at `z = 0`. Wall-mounted split AC units include a sleek architectural backing column grounded at `z = 0`.
4. **Clutter-Free Resting State**: `ApplianceBadge` is hidden (`opacity={0}`) at rest and smoothly revealed on hover, selection, or when inactive (`خاموش`), keeping the SVG scene clean while preserving DOM/screen-reader accessibility.
5. **Material Differentiation**: Brushed stainless steel (`Refrigerator`, `Kettle`), warm oak/walnut (`TV Console`, `Computer Desk`), matte alabaster (`Washing Machine`, `AC`), linen shade with warm ambient floor glow (`Lamp`), and deep OLED glass reflections (`TV`, `Monitor`).
