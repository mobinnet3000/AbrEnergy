# Integrated Validation (Cross-Phase 20.1 + 20.2 + 20.3)

- Verified end-to-end flow in `test_cross_phase_calculator_pdf_and_energy_card_use_city_psh`:
  - City `یزد` (`psh=6.50`, `zone_3` Taban `#FF006E` with representative `psh_value=6.25`).
  - `calculate_solar_system()` uses `city.psh` (`6.50`), yielding `P = 1000 / (6.50 * 0.76) = 202.43 W`.
  - `generate_calculation_pdf(..., lang="fa")` generates valid `%PDF` with bundled Vazirmatn Regular/Bold.
  - `render_energy_card_png(..., lang=...)` generates valid PNGs in `fa`, `en`, and `ar`.
- Approved engineering formulas (`P = E / (PSH * 0.76)`, `B = (1.25 * E * D) / V`) and coefficients (`0.76`, `1.25`) remain untouched.
