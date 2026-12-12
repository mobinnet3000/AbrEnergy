# Phase 28 — Solar Isometric Visualization Report

## 1. Architecture & Shared Visual Model

- **Frontend (`abr-energy-frontend/src/components/calculator/isometric/IsometricBuilding.tsx`)**:
  - Upgraded `computeRooftopPanelGeometries()` to place solar panels on aluminum mounting struts and rails on the building roof at an **apparent ~30° tilt** (`tiltLift ≈ depthPx * 0.577`), with drop shadows, 3D frame rims, and glass specular highlights.
  - Exported `bucketVisualPanelCount(realCount)` enforcing exact non-overlapping visual tiers:
    - `<= 0` or invalid → `0`
    - `1..2` → `2`
    - `3..5` → `4`
    - `6..10` → `8`
    - `> 10` → `12`
  - Removed panel count text from the rooftop badge so only the visual panels are shown (per Scope B.3).
  - Added `readOnly` prop for clean display on the Results page.
- **Backend (`AbrEnergy/apps/calculator/isometric_renderer.py`)**:
  - Built a shared Python vector & PNG renderer using the exact same isometric building coordinates, room slots, equipment placement, 2/4/8/12 bucketing, and 30°-tilted rooftop panel geometry:
    - `build_isometric_reportlab_drawing()` → crisp vector `Drawing` embedded on Page 2 of the PDF report.
    - `render_isometric_png_image()` → 2x-supersampled RGBA Pillow image embedded in the Energy Card PNG.

## 2. Engineering Isolation

- The ~30° roof angle is strictly a visual rendering parameter and is **never** used in backend PV sizing calculations (`P = E / (PSH * 0.76)`), nor presented as a certified installation tilt angle.
- Real calculated `panel_count` remains unchanged in `CalculationHistory`, `EnergyCard`, and backend sizing logic.
