# Phase 20.3 Evidence

## Captured Raw Logs (2026-12-02 Closure Review)
- `pytest-phase20.3.log`: Raw output of `python -m pytest apps/calculator/tests/test_phase20_psh_zones_and_cities.py -v` (**31 passed in 11.40s**: 27 zone/boundary tests in `TestPhase20OfficialPSHZones` + 4 city/Excel/conflict/PDF integration tests in `TestPhase20IranCitiesAndIntegration`).
- Direct Excel dataset verification (`E:\Ilia Jamali\prog\abar\calculator\Iran-Cities - PSH.xlsx`) confirmed: 31 provinces, 1,123 cities, 0 duplicate `(province, city)` pairs, 0 rejected rows, PSH range `3.78`–`6.94`, zone distribution `zone_1: 164`, `zone_2: 183`, `zone_3: 511`, `zone_4: 265`.
- Local SQLite DB remains unseeded; staging/production DBs were not modified.
