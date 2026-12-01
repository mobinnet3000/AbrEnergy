# Engineering Formula & Domain Integrity Regression Report

## Non-Modification Guarantee
No approved solar sizing coefficients, battery voltage rules, rounding behavior, appliance bounds, solar zone mappings, or PSH values were modified in Phase 19.4:
- **Solar array formula**: `P = E / (PSH * 0.76)`
- **Battery bank formula**: `B = (1.25 * E * D) / V`
- **Nominal voltages**: Lithium = `48V`, Lead-Acid = `12V`
- **Panel rounding**: Ceiling rounding (`math.ceil(P / P_panel)`)
- **Max appliance quantity**: `1000`
- **City-to-zone & PSH assignments**: Unchanged (`seed_calculator_foundation.py` untouched)
- **Catalog & RBAC permissions**: `IsCalculatorAdmin` and `IsAuthenticated` history boundary preserved

## UI Defects Fixed Without Formula Alteration (Scope E)
1. **Eliminated `P = P =` and `B = B =` double prefixes** in calculation step breakdowns (`calculator/page.tsx`).
2. **Removed duplicate `AE-620M` / hardcoded `DEFAULT` entry** in the panel selector; dynamically preselects the backend `is_default` panel.
3. **Reflected backend default changes dynamically**: Changing `is_default` in `/admin/panels` updates the public calculator selection on reload with zero code changes.
4. **Custom PSH override badge**: Editing PSH manually after picking a city now surfaces `custom_psh_active`.
5. **Appliance Builder empty state & quick-add a11y**: Removed `selectedAppliances.length <= 1` block, added `Clear All` / `Reset Defaults`, and added `aria-label` on quick-add inputs and `+` button.

## Regression Suite Verification
- Backend `test_engineering_calculator.py`, `test_phase14_foundation.py`, `test_phase15_load_builder.py`, `test_phase16_solar_sizing.py`, `test_phase17_1_server_authoritative.py`, `test_phase18_energy_card_gamification.py`, `test_phase19_2_remediation.py`, `test_phase19_analytics.py`, and `test_phase19_4_remediation.py`: **100% pass (172 calculator tests passing inside the 574 total backend tests)**.
- Frontend `calculator-flow.test.tsx`, `phase16-recommendations.test.tsx`, `phase-15-load-builder.test.tsx`, `phase-17-1-payload-integrity.test.tsx`, `phase-17-interactive-builder.test.tsx`, `phase-18-energy-card-gamification.test.tsx`, and `phase-19-4-remediation.test.tsx`: **100% pass**.
