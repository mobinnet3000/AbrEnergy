# Phase 22.4 — Visual Audit & Design Gap Analysis

**Date:** 2026-12-07  
**Baseline:** Phase 22.3 (`IsometricBuilding.tsx`, `IsometricApplianceSvgs.tsx`, `applianceRepresentation.ts`, and 9 screenshots in `docs/reports/phase-22.3/evidence/`)

---

## 1. Executive Summary of Visual Audit

An inspection of all nine Phase 22.3 screenshots and the underlying SVG geometry (`IsometricBuilding.tsx`, 956 lines; `IsometricApplianceSvgs.tsx`, 1823 lines) reveals that while Phase 22.3 established reliable appliance identity mapping (`applianceRepresentation.ts`) and basic 3D-projected boxes (`IsoBox`), the overall visualization still reads as a **technical schematic diagram with flat SVG icons** rather than a **sophisticated 3D architectural miniature diorama**.

---

## 2. Concrete Visual Shortcomings Identified

### 2.1 Building Architecture & Ground Plane
1. **Schematic Wireframe Ground Plane:** `ground-plane` uses a large mint-green diamond (`#ECFDF5` to `#D1FAE5`) with a `#A7F3D0` stroke and crossed grid lines (`01-full-building-overview.png`). This creates a 2D CAD/blueprint aesthetic rather than a grounded architectural model base or studio plinth.
2. **Flat, Paper-Thin Walls & Missing Interior Partitions:** Back walls (`194,338 → 500,166` and `500,166 → 806,338`) are single-polygon planes with zero thickness, no top wall cap, no baseboard/skirting trim, and no corner bevels. The interior divider is a 6px-wide flat green vertical strip (`points="497,166 503,166 503,338 497,338"`) instead of an architectural cutaway partition wall with a doorway opening.
3. **Flat Window Rectangles:** Windows are single light-blue polygons with a single center line (`strokeWidth="1.3"`). They lack recessed exterior/interior frames, window sills, mullions, and realistic glass specular reflections.
4. **Floating Mint-Green Roof Slab:** The rooftop (`500,80 → 700,195 → 500,310 → 300,195`) is a mint-green (`#CCFBF1`) floating diamond with a dashed border in preview mode and a tiny green vertical rectangle for the inverter. It looks detached from the walls (no structural columns/pillars or parapet depth) and its color palette feels clinical/schematic rather than architectural concrete, anodized aluminum, and photovoltaic glass.
5. **Overlapping Rooftop Pill:** In `01-full-building-overview.png` and `03-tv-representation.png`, the rooftop title and pill (`آرایه فتوولتائیک و اینورتر خورشیدی` at `y=54` and `y=72`) sit directly over the top corner (`y=80`) of the roof diamond, causing visual collision.

### 2.2 Material System & Surfaces
1. **Indistinguishable Floor Surfaces:** Living room flooring (`#FFFBF5`) only has 3 thin diagonal lines (`#F1E8DC`); kitchen flooring (`#F0FDF4`) is tinted pastel green with faint grid lines; climate and utility zones are flat rectangles floating outside/in front of the main rooms. None of these read as warm natural oak, honed porcelain/stone tile, or architectural concrete.
2. **Plastic/Flat Appliance Finishes:** Metals (`iso-steel-front`) and whites (`iso-white-front`) lack subtle multi-stop directional shading, edge highlights, and surface separation between panels, doors, and trim.

### 2.3 Camera Views, Framing & Occlusion
1. **Ineffective Close-Up View (`02-closeup-living-room.png`):** `VIEW_BOX_MAP.closeup` is `'95 65 810 550'`, which is 81% of the `overview` (`'0 0 1000 680'`). Clicking "Close-up" barely zooms in and still shows the entire building, failing to showcase appliance industrial-design details.
2. **Detail Card Occlusion:** In `02-closeup-living-room.png` through `08-interior-view-multiple-appliances.png`, the floating detail card (`bottom-3 start-3`) covers the entire utility zone (water pump) and overlaps the bottom-left edge of the living room.
3. **Missing Depth Sorting (Painter's Algorithm):** Appliances in `IsometricBuilding.tsx` are rendered in `Object.keys(zonePlacements)` order rather than sorted by isometric depth (`y` / `u + v`). When multiple appliances occupy adjacent slots, back-row objects can render on top of front-row objects.
4. **Unnatural Zone Placement (`02-closeup-living-room.png`, `06-ac-and-fan-representations.png`):** In `02`, `05`, `06`, `07`, the washing machine appears on the far left of the living room (`[295, 345]`) or overlapping the floor lamp, and the AC unit is not clearly visible against a wall because `climate` slots (`[445, 435]`) sit in the middle of an open floor pad rather than mounted on an architectural wall.

### 2.4 Appliance Industrial-Design Fidelity
1. **Television (`IsometricTV`):** Reads as a brown rectangular block with a flat blue-gradient rectangle on top. Lacks ultra-thin display bezel depth, rear chassis housing, realistic metallic stand/pedestal, subtle screen reflection, and soundbar proportions.
2. **Refrigerator (`IsometricRefrigerator`):** Looks like a small gray box with thin black lines for door seams and handles. Needs proper height-to-width proportions, recessed door gap shadows, 3D extruded brushed-metal handles, distinct variant geometry (Mini 5ft, Single Door 12ft, Combo 16ft, Side-by-Side 32ft, Chest Freezer), and top/side bevels.
3. **Washing Machine (`IsometricWashingMachine`):** The circular door is a flat blue circle pasted on a white box (`05-washing-machine-representation.png`). It lacks a recessed rubber gasket ring, multi-layer glass porthole, internal stainless drum texture, recessed detergent drawer handle, and tactile rotary dial.
4. **Fan (`IsometricFan`):** Drawn as a 2D front-facing circle on a vertical line (`02`, `06`), breaking the isometric 29.36° projection. Needs true isometric elliptical cage/blades, motor housing depth, and weighted pedestal base.
5. **Air Conditioner (`IsometricAirConditioner`):** Needs to sit naturally high on an interior wall with realistic casing depth, front intake grille, recessed air outlet, and angled louvers.
6. **Lighting, Cooler, Computer, Kettle, Microwave, Water Pump:** Need cohesive 3D industrial-design silhouettes, recessed panels, feet/bases, and consistent directional lighting.

### 2.5 Lighting & Shadows
1. **Inconsistent Shadow Model:** `ContactShadow` uses a small offset polygon (`offsetU=2, offsetV=2`), while lamps use a centered ellipse (`cx=1, cy=2`), and the building uses a vertical `feDropShadow(dx=0, dy=12)`. There is no unified directional key light (e.g., upper-left front-top light casting soft directional shadows toward the lower-right, with warm/cool ambient fill).
2. **Weak Wall/Floor Ambient Occlusion:** Where walls meet floors and where appliances sit on floors, there is no soft contact occlusion to ground objects physically.

### 2.6 Mobile Responsiveness (`09-mobile-visualization.png`)
- At 390px mobile width, the entire `1000x680` overview is scaled down ~2.5x. Zone labels (`اتاق نشیمن و کار`, `آشپزخانه و برودت`) shrink to unreadable ~4px blurs, and appliances become tiny thumbnails with low-contrast silhouettes.

---

## 3. Concrete Remediation Plan for Phase 22.4

1. **Centralized Architectural Primitives (`IsometricPrimitives.tsx`):** Unify `ISO_SLOPE = 0.5625`, directional key-light shading (`top` brightest, `left` mid-lit, `right` shaded), studio plinth, layered contact shadows, glass/metal/oak/porcelain material defs.
2. **Architectural Diorama (`IsometricBuilding.tsx`):** Replace wireframe ground with a refined architectural plinth; add thick cutaway walls with top caps, baseboards, recessed framed windows with sills/mullions, interior partition wall with doorway, warm oak living room planks, honed porcelain kitchen tiles, and an architectural rooftop parapet with realistic PV mounting racks and inverter cabinet.
3. **Deterministic Depth Sorting & Wall Anchoring:** Sort all floor appliances by isometric depth (`posY`) and mount wall-hung AC units on actual wall coordinates.
4. **Industrial-Design Appliance Upgrade (`IsometricApplianceSvgs.tsx`):** Rebuild all 12 appliance renderers (including catalog variants) with true isometric projection, recessed openings, 3D handles/bezels, subtle glass reflections, and consistent directional shadows.
5. **Art-Directed Camera Views & Mobile Polish:** Tighten `closeup` (`220 210 560 360` or dynamic focus), `rooftop`, and `interior` viewBoxes; prevent rooftop pill overlap; hide tiny micro-labels on narrow mobile viewports while keeping silhouettes crisp and detail panel dismissible.
