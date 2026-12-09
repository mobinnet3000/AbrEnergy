# Phase 22.1 — Isometric Visual Audit

**Component Audited:** `abr-energy-frontend/src/components/calculator/isometric/IsometricBuilding.tsx`, `IsometricApplianceSvgs.tsx`, `ApplianceCatalogGrid.tsx`, `calculator/page.tsx`

## 1. Findings & Root Causes

1. **Flat Architectural Geometry:**
   - The building cutaway used two basic flat polygons for Living Room and Kitchen, with no windows, no floor perspective lines, no foundation ambient shadow, and no dedicated zone pads for Climate and Utility appliances.
   - The rooftop diamond had no inner parapet trim, and solar panels were pasted as flat blue rectangles without mounting rails or glass specular highlights.
2. **No Camera / View Switcher:**
   - Users could only view the entire scene at one fixed `viewBox="0 0 1000 680"`, with no close-up, rooftop/PV detail, or interior cutaway view.
3. **Brittle / Duplicated Appliance Representation Mapping:**
   - `resolveApplianceMeta` lived inside `ApplianceCatalogGrid.tsx` only, duplicating logic and mixing catalog `icon` checks with hardcoded Persian keyword substring checks (`تلویزیون`, `یخچال`, etc.).
   - `calculator/page.tsx` (Edit mode) and `CustomApplianceDialog.tsx` did not use a shared representation library at all, causing Edit mode to hardcode `icon: 'generic'` and `zone: 'living'` for every restored item.
   - Missing dedicated representations for `washing_machine` and `fan`.
4. **Qualitative Energy Flow & Reduced Motion:**
   - Energy flow conduits only connected Living and Kitchen (omitting Climate and Utility) and used unconditional SVG `<animate>` and Tailwind `animate-pulse` without checking `prefers-reduced-motion`.
5. **Mobile Interaction:**
   - Inspection tooltip relied primarily on desktop hover and lacked an explicit close button for mobile tap dismissal.
