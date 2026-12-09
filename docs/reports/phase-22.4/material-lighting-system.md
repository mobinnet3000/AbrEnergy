# Phase 22.4 — Material & Lighting System

Centralized in `abr-energy-frontend/src/components/calculator/isometric/IsometricPrimitives.tsx`.

## 1. Unified Directional Lighting Model
- **Key Light:** Upper-left-front studio light.
  - **Top faces (`z = z1`):** Brightest values (`#FFFFFF` / `#F8FAFC` / `#CFA173`).
  - **Front-left faces (`v = v1`):** Mid-lit primary gradients (`url(#iso-steel-front)`, `url(#iso-white-front)`, `url(#wall-left-plaster)`).
  - **Front-right faces (`u = u1`):** Shaded secondary gradients (`url(#iso-steel-side)`, `url(#iso-white-side)`, `url(#wall-right-plaster)`).
- **Bevel Highlights:** `IsoBox` supports `bevelHighlight` to draw crisp specular polylines along top-front ridges.
- **Contact & Cast Shadows:** `ContactShadow` renders a two-layer shadow on `z=0`: a soft directional cast shadow shifted toward `(+u, +v)` and a tight ambient-occlusion footprint directly beneath the base.
- **Wall-Floor Ambient Occlusion:** Soft shadow strips (`fillOpacity="0.09"` / `"0.11"`) ground both back walls onto the oak and porcelain floors.

## 2. Physical Material Differentiation
- **Warm Natural Oak (`#oak-floor-base`):** Multi-stop warm honey-oak gradient with staggered isometric plank seams and cross-joints.
- **Honed Porcelain Stone (`#stone-floor-base`):** Neutral matte limestone/porcelain with subtle 3×3 grout lines.
- **Plaster Walls (`#wall-left-plaster`, `#wall-right-plaster`):** Warm off-white architectural plaster with crisp baseboards and wall caps.
- **Brushed Stainless Steel (`#iso-steel-front`, `#iso-steel-side`, `#iso-steel-sheen`):** Cool metallic gradient paired with an angled specular sheen polygon.
- **Deep Glass & Displays (`#tv-screen-grad`, `#tv-screen-glow`, `#iso-drum-glass`, `#window-glass-grad`):** Dark reflective substrates with diagonal specular highlights, distinct from matte enamel and plaster.
- **Day & Night Modes:** `IsometricMaterialDefs({ isNightMode })` adapts all backdrop, plinth, floor, wall, and window gradients coherently.
