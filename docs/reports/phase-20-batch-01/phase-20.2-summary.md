# Phase 20.2 Summary

- Implemented `AbrEnergy/apps/calculator/psh_zones.py` as the single authoritative backend classifier:
  - Zone 1 (`zone_1`): پرتو / Ray (`PSH < 5.5`), `#2EC4B6`
  - Zone 2 (`zone_2`): شعله / Flare (`5.5 <= PSH < 6.0`), `#3AB6FF`
  - Zone 3 (`zone_3`): تابان / Taban (`6.0 <= PSH <= 6.5`), `#FF006E`
  - Zone 4 (`zone_4`): خورشیدی / Khorshidi (`PSH > 6.5`), `#FB5607`
- Fixed duplicate `6.50` representative values in `seed_calculator_foundation.py`.
- Added `abr-energy-frontend/src/lib/psh-zones.ts` and updated calculator + admin zones UI for `fa`/`en`/`ar` localization and official colors.
- All boundary tests (`5.49`, `5.50`, `5.99`, `6.00`, `6.49`, `6.50`, `6.51`) and invalid-input tests passed.
