# Phase 22 — Calculator Inputs Audit

Every input field in `SolarEngineeringCalculateSerializer` (`AbrEnergy/apps/calculator/api/v1/serializers/calculator.py`) was audited against `calculate_solar_system()` (`AbrEnergy/apps/calculator/services.py`):

| Field | Required | Role in Calculation Engine | Public UI Decision (Phase 22) |
|---|---|---|---|
| `appliances[].appliance_id` | Yes (catalog) | Resolves DB-authoritative `power_w` and `min/max_daily_hours` | **Keep** (Step 2: Catalog Accordion) |
| `appliances[].variant_id` | Conditional | Resolves variant `power_w` and hour bounds when appliance has variants | **Keep** (Step 2: Compact selector) |
| `appliances[].quantity` | Yes (`>= 1`) | `Energy = Power × Quantity × Usage Hours` | **Keep** (Step 2: Quantity stepper) |
| `appliances[].usage_hours` | Yes (`0.01–24`) | `Energy = Power × Quantity × Usage Hours` | **Keep** (Step 2: Daily hours input) |
| `appliances[].is_custom` / `name` / `power_w` | Conditional | Custom appliance load entry when `is_custom=true` | **Keep** (Step 2: Custom Appliance Dialog) |
| `psh` | Yes (`> 0`) | `P = E / (PSH × 0.76)` — resolved from selected `City.psh` | **Keep** (Derived from Step 1 City selection; not shown as raw formula) |
| `city` | Optional | Stored on `CalculationHistory.city`, PDF, and Energy Card | **Keep** (Derived from Step 1 City selection) |
| `autonomy_days` | Yes (`> 0`) | `B = (1.25 × E × D) / V` | **Keep** (Step 3: Autonomy Days) |
| `battery_type` | Yes (`lithium` / `lead_acid`) | Determines nominal voltage `V` (`48V` vs `12V`) in `B` | **Keep** (Step 3: Battery Type) |
| `panel_id` / `panel_rated_power_w` | Optional | Defaults server-side via `SolarPanel.get_default_panel()` | **Remove from Public UI** (Backend uses default panel automatically; no `AE-620M` / `620W` exposed) |
| `save_history` | Optional | Persists `CalculationHistory` and returns `history_id` | **Set `true`** on Calculate to power independent Results page |
