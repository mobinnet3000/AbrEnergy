# Phase 22 — Environmental Impact Methodology & Provenance

## Single-Source-of-Truth Configuration
Maintained in `AbrEnergy/apps/calculator/environmental.py` (`DOCUMENTED_GRID_FACTOR_CONFIG` and `DOCUMENTED_TREE_FACTOR_CONFIG`):

### 1. Iran Electricity Grid Emission Factor
- **Region:** Iran
- **Value:** `0.65953 kg CO2e/kWh`
- **Reference Year:** 2025
- **Source:** Ember Yearly Electricity Data (2026), republished by Our World in Data
- **URL:** https://sustainabilityreference.com/emission-factors/factor/owid-ember-electricity-grid-average-ir-2025
- **Scope & Limitation:** Average lifecycle electricity grid emission intensity for Iran (including upstream fuel supply and plant construction). It is **not** a marginal emission factor and **not** a direct measurement of net lifecycle emissions avoided by the solar system.

### 2. Annual Displaced Electricity Assumption
- `Annual displaced electricity (kWh/year) = Valid daily load energy (kWh/day) × 365`
- `Estimated avoided emissions (kg CO2e/year) = Annual displaced electricity × 0.65953`
- Displayed as an **approximate estimate of avoided equivalent emissions if displacing grid electricity**.

### 3. Urban Tree Equivalency Indicator
- **Value:** `0.060 metric ton CO2 / urban tree / year` (`60.0 kg CO2 / tree / year`)
- **Source:** US EPA — Greenhouse Gas Equivalencies Calculator, Calculations and References
- **URL:** https://www.epa.gov/energy/greenhouse-gas-equivalencies-calculator-calculations-and-references
- **Scope & Limitation:** Visual indicator only ("معادل جذب سالانه درختان شهری"). Not presented as actual planted trees and not claimed to be specific to Iranian tree species or climates.

### 4. Missing/Invalid Input Guard
- If `daily_consumption_kwh` is `None` or `<= 0`, `get_documented_environmental_impact()` returns `{"available": False}` and no environmental numbers are rendered.
- Existing `EnvironmentalFactor` model and `get_environmental_metrics()` remain intact (all Phase 18.3 tests pass).
