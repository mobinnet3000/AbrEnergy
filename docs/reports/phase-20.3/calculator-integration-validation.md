# Phase 20.3 — Calculator Integration Validation

## 1. End-to-End City -> PSH -> Zone -> Sizing -> PDF/Card Flow
- Selecting a province loads its cities from `/api/v1/calculator/catalog/cities/`.
- Selecting a city loads `city.psh` into the calculator's PSH input and displays the city's zone name (localized for `fa`/`en`/`ar`) and official zone color.
- PV sizing (`P = E / (PSH * 0.76)`) and battery sizing (`B = (1.25 * E * D) / V`) remain completely unchanged and use the city's verified `city.psh` (NOT the zone's representative `psh_value`).
- Verified in `test_cross_phase_calculator_pdf_and_energy_card_use_city_psh` with Yazd (`city.psh = 6.50`, `zone_3` Taban `representative_psh = 6.25`): `P = 1000 / (6.50 * 0.76) = 202.43 W`, and both PDF (`generate_calculation_pdf`) and Energy Card PNG (`render_energy_card_png` in `fa`, `en`, `ar`) preserve the city and PSH snapshot.
