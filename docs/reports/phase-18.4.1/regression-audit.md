# Phase 18.4.1 — Regression Audit

---

## 1. Engineering Constants Verification (Code Inspection)

Verified in `AbrEnergy/apps/calculator/calculator.py` and `AbrEnergy/apps/calculator/services.py`:
- **`0.76` (`SOLAR_PERFORMANCE_COEFFICIENT`):** Unchanged (`services.py:40`, `P = E / (PSH × 0.76)`).
- **`1.25` (`BATTERY_SAFETY_COEFFICIENT`):** Unchanged (`calculator.py:59`, `services.py:41`, `B(Ah) = (1.25 × E × D) / V`).
- **Solar Panel `620W` / `550W`:** `DEFAULT_PANEL_RATED_POWER_W = Decimal("620.00")` (`services.py:42`, `AE-620M`), `PANEL_STANDARDC_POWER = Decimal("550")` (`calculator.py:22`).

---

## 2. Functional & Regression Suites Executed (`abrenv_test` PostgreSQL)

All 491 backend tests and 837 frontend tests executed cleanly with Exit Code `0` in this audit:

| Area | Verification Source | Result |
|---|---|---|
| Catalog / Custom / Mixed Appliances | `test_phase17_1_server_authoritative.py` (23 tests) | **PASS** (within 491) |
| Server-Authoritative Calculation & `0.76` / `1.25` | `test_engineering_calculator.py`, `test_calculator.py`, `test_phase18_3_security_privacy_env.py` | **PASS** (within 491) |
| Calculation History & PDF Export | `test_phase17_1_server_authoritative.py`, `test_phase18_3_security_privacy_env.py` | **PASS** (within 491) |
| Solar Panel `620W` / `550W` Sizing | `test_phase16_solar_sizing.py` | **PASS** (within 491) |
| Energy Card & Gamification | `test_phase18_energy_card_gamification.py`, `EnergyCardVisual.test.tsx` | **PASS** (within 491 / 837) |
| PSH City Dataset & Zoning | `test_phase14_foundation.py` | **PASS** (within 491) |
| Environmental `UNAVAILABLE` State | `test_unavailable_and_provisional_factors_never_expose_numbers` | **PASS** (within 491) |
| Frontend `fa/en/ar` & Mobile E2E | `phase-18-4-security-e2e.spec.ts` | **BLOCKED** (not re-run due to port `8000` live server) |
