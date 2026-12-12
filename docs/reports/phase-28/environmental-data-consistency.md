# Phase 28 — Environmental Data Consistency Report

## 1. Inconsistency Identified
- Previously, the Results page (`results/[id]/page.tsx`) used `get_documented_environmental_impact()` (Ember/OWID 2025 Iran grid factor `0.65953 kg CO2e/kWh` + US EPA urban tree equivalency `0.060 metric ton CO2 / urban tree / year`), whereas `EnergyCardVisual.tsx` rendered `environmental_metrics` (Zagros Oak `Quercus brantii Lindl.` `UNAVAILABLE` text) and `card_image.py` omitted environmental data altogether.

## 2. Single Source of Truth Resolution
- **Unified Presenter (`AbrEnergy/apps/calculator/output_presenter.py`)**: All three public outputs (Results Page, PDF Report, and Energy Card PNG/UI) now consume `get_documented_environmental_impact(daily_kwh)` from `AbrEnergy/apps/calculator/environmental.py`.
- **Consistent Framing**:
  - Values are explicitly presented as **estimates** (برآورد تقریبی), never measured lifecycle reductions.
  - Sources are attributed accurately to **Ember / Our World in Data (2025 Iran grid average, 0.65953 kg CO2e/kWh)** and **US EPA (0.060 metric ton CO2 / urban tree / year)**.
  - When `daily_consumption_kwh <= 0` or `available` is `False`, no fabricated numbers are displayed (`UNAVAILABLE`).
  - Zagros Oak (`Quercus brantii Lindl.`) text is never mixed with US EPA urban tree numbers.
