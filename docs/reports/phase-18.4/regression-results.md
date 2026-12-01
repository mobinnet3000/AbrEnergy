# Phase 18.4 — Regression Results

## 1. Calculator & Engineering Integrity
- **Engineering Constants Preserved:** `0.76` (`BATTERY_SAFETY_COEFFICIENT`) and `1.25` (`SOLAR_PERFORMANCE_COEFFICIENT`) untouched.
- **Catalog, Custom (`is_custom=True`), Mixed & Server-Authoritative Validation:** All passed in `test_phase14_foundation.py`, `test_phase15_load_builder.py`, `test_phase16_solar_sizing.py`, `test_phase17_1_server_authoritative.py`, `test_phase17_catalog_builder.py`, `test_engineering_calculator.py`.
- **620W & 550W Solar Panels, Calculation History & PDF Export:** Passed.

## 2. Energy Card & Privacy
- **Private Card & PNG Download (No Phone Required):** Passed in pytest and Playwright E2E (`phase18-4-private-card-fa.png`).
- **Public Publish / Token / Regenerate / Revoke / Zero PII:** Passed in pytest and Playwright E2E (`phase18-4-public-en.png`, `phase18-4-public-ar.png`, `phase18-4-public-fa-mobile.png`).

## 3. Gamification
- **Progress, Achievement Unlock, Idempotency & PostgreSQL Concurrency:** Passed (`test_phase18_energy_card_gamification.py`, `test_phase18_4_security_auth_audit.py`).

## 4. PSH & Environmental Modeling
- **PSH (1,123 cities / 31 provinces):** Untouched.
- **Environmental (*Quercus brantii* Lindl., 15 years, `UNAVAILABLE`):** No fabricated CO₂ or tree-count values; verified in pytest and Playwright E2E (`fa/en/ar`).
