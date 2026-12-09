# Phase 22.4 — Appliance Industrial-Design Audit

All 12 appliance renderers in `IsometricApplianceSvgs.tsx` were audited against the real backend catalog (`seed_calculator_foundation.py`) and rebuilt on `IsometricPrimitives.tsx`:

| Icon Key | Catalog Variants Covered | Key Industrial-Design Upgrades |
|---|---|---|
| `tv` | 32", 43", 55" 4K, Legacy LCD | Ultra-thin chassis (`panelDepth` 1.6 vs 3.8 for Legacy), anodized aluminum bezel, brushed pedestal neck/base, deep dark glass screen with diagonal specular reflection, walnut console with steel legs, recessed shelf, and slim soundbar. |
| `refrigerator` | Mini 5ft, Single 12ft, Combo 16ft, Side-by-Side 32ft, Chest Freezer | Distinct geometry per variant: recessed leveling plinth, 3D extruded brushed-steel handles, horizontal/vertical door seams, digital temp strip, water/ice dispenser alcove (Side-by-Side), hinged top lid & louvers (Chest). |
| `washing_machine` | Washer / Washing Machine | Satin white enamel cabinet on dark-graphite plinth; recessed detergent drawer, tactile rotary program dial, digital LED strip; true isometric multi-layer recessed porthole (`IsometricEllipsePoints` on `v=13.15`: chrome rim → rubber gasket → stainless drum cavity + baffle → glass specular reflection). |
| `ac` | Split AC (8k–24k BTU) | Wall-mounted indoor split unit anchored high on the north-west wall (`[418, 216]`) with wall bracket, front intake seam, recessed lower outlet with louvers, digital display, and laminar cool-air streamlines (`data-testid="ac-breeze-waves"`). |
| `fan` | Pedestal / Standing Fan | Weighted circular base, telescopic stand with metallic highlight, rear cylindrical motor housing, true isometric elliptical safety cage, 3 angled blades, and chrome hub cap. |
| `lighting` | LED / CFL / Incandescent Bulbs | Weighted brushed-brass base, slender stem with specular highlight, warm alabaster drum shade, inner bulb glow, and soft floor light pool. |
| `cooler` | Evaporative Cooler (3500–7000 CFM) | Steel support legs, enamel cabinet, top water-cap lid, recessed front air-duct louvers, and louvered wet-pad side panel. |
| `computer` | Desktop PC, Office/Gaming Laptop, Internet Modem | Variant-aware: Desktop (oak desk, steel legs, under-desk tower, aluminum monitor stand, ultrawide screen, keyboard & mouse), Laptop (open clamshell on desk), Modem (compact graphite chassis with dual antennas and status LEDs). |
| `kettle` | Electric Kettle & Tea Maker | 360° power base, tapered brushed stainless body, ergonomic matte handle, pouring spout, and power LED; placed on the kitchen counter ledge. |
| `microwave` | Microwave Oven | Rubberized feet, brushed-steel housing, recessed dark-glass window with warm active interior glow, vertical handle, and control keypad; placed on the kitchen counter ledge. |
| `pump` | Domestic Water Pump (0.5–2.0 HP) | Bolted steel skid, finned emerald-enamel motor housing, cast-iron volute pump head, and top pressure gauge with needle. |
| `generic` | Custom / Fallback Appliances | Brushed-steel smart appliance module with recessed dark status panel. |
