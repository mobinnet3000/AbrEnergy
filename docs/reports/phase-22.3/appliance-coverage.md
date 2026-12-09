# Appliance Catalog Coverage — Phase 22.3

## Audit Source
Audited directly against:
- Live API: `GET http://localhost:8000/api/v1/calculator/catalog/appliances/`
- Seed command: `AbrEnergy/apps/calculator/management/commands/seed_calculator_foundation.py`
- Resolver: `abr-energy-frontend/src/components/calculator/isometric/applianceRepresentation.ts`

## Official Catalog Appliances (9 / 9 Covered)

| # | Catalog Name (FA / EN) | Category Slug | `icon` | Zone | SVG Component | Variant-Aware Geometry |
|---|---|---|---|---|---|---|
| 1 | لامپ روشنایی / Lighting Bulb | `lighting` | `lighting` | `living` | `IsometricLamp` | Architectural floor lamp + secondary table lamp when `quantity > 1` |
| 2 | یخچال و فریزر / Refrigerator & Freezer | `refrigeration` | `refrigerator` | `kitchen` | `IsometricRefrigerator` | Combo/Single-Door, Side-by-Side (with dispenser), Mini Fridge, Chest Freezer |
| 3 | تلویزیون و صوتی / Television & Audio | `display-audio` | `tv` | `living` | `IsometricTV` | 32", 43", 55" OLED/LED panel widths on walnut media console + soundbar |
| 4 | کولر گازی (اسپلیت) / Air Conditioner (Split) | `cooling-heating` | `ac` | `climate` | `IsometricAirConditioner` | Wall-mounted split unit on backing column + animated cool breeze (`ac-breeze-waves`) when active |
| 5 | کولر آبی / Evaporative Cooler | `cooling-heating` | `cooler` | `climate` | `IsometricCooler` | Louvered wet-pad housing, service cap, air supply duct collar |
| 6 | رایانه و لپ‌تاپ / Computer & Laptop | `computers-it` | `computer` | `living` | `IsometricComputer` | Desktop PC + Monitor + Keyboard, Laptop, or Dual-Antenna Modem/Router |
| 7 | چای‌ساز و کتری برقی / Electric Kettle & Tea Maker | `kitchen-home` | `kettle` | `kitchen` | `IsometricKettle` | Brushed-steel kettle on compact counter pedestal + steam wisps when active |
| 8 | مایکروویو و ماکروفر / Microwave Oven | `kitchen-home` | `microwave` | `kitchen` | `IsometricMicrowave` | Matte-charcoal microwave on compact counter + warm interior glow when active |
| 9 | پمپ آب خانگی / Domestic Water Pump | `pumps-machinery` | `pump` | `utility` | `IsometricWaterPump` | Ribbed cast-teal motor, steel volute chamber, riser pipe & pressure gauge |

## Extended & Fallback Representations (3 / 3 Covered)

| Key | Source | Zone | SVG Component | Purpose |
|---|---|---|---|---|
| `washing_machine` | Custom / Admin / Legacy | `utility` | `IsometricWashingMachine` | Front-loading washer with isometric elliptical glass porthole & control fascia |
| `fan` | Custom / Admin / Legacy | `climate` | `IsometricFan` | Weighted pedestal stand fan with protective grille & aerodynamic blades |
| `generic` | Unknown / Legacy Fallback | `living` | `IsometricGeneric` | Safe, recognizable smart-load module; never impersonates another appliance |

## Explicitly Unsupported / Not in Catalog
- **Dishwasher (`dishwasher`)**: Not present in the official AbarEnergy appliance catalog (`seed_calculator_foundation.py` or live `/catalog/appliances/`). No fabricated catalog record was added.
- **Ceiling Fan (`ceiling_fan`)**: Not present in the official catalog; pedestal/stand fan (`fan`) is supported for custom/legacy fan entries.
