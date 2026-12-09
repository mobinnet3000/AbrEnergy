# Phase 20.2 — Boundary Test Results

## Backend Boundary Tests (`test_phase20_psh_zones_and_cities.py`)
| PSH Input | Expected Zone | Persian | English | Color | Status |
|---|---|---|---|---|---|
| `3.78` | `zone_1` | پرتو | Ray | `#2EC4B6` | PASSED |
| `5.49` | `zone_1` | پرتو | Ray | `#2EC4B6` | PASSED |
| `Decimal("5.499")` | `zone_1` | پرتو | Ray | `#2EC4B6` | PASSED |
| `5.50` / `5.5` | `zone_2` | شعله | Flare | `#3AB6FF` | PASSED |
| `5.99` | `zone_2` | شعله | Flare | `#3AB6FF` | PASSED |
| `6.00` / `6.0` | `zone_3` | تابان | Taban | `#FF006E` | PASSED |
| `6.49` | `zone_3` | تابان | Taban | `#FF006E` | PASSED |
| `6.50` / `6.5` | `zone_3` | تابان | Taban | `#FF006E` | PASSED |
| `6.51` | `zone_4` | خورشیدی | Khorshidi | `#FB5607` | PASSED |
| `6.94` | `zone_4` | خورشیدی | Khorshidi | `#FB5607` | PASSED |

Invalid inputs (`None`, `""`, `"   "`, `"invalid"`, `True`, `False`, `0`, `"0.00"`, `-1`, `"-5.5"`, `"12.01"`, `NaN`, `Infinity`): **13/13 rejected with `ValueError` (PASSED)**.

## Frontend Boundary Tests (`phase-20-psh-zones-and-cities.test.tsx`)
- `5.49`, `5.5`, `5.99`, `6.0`, `6.49`, `6.5`, `6.51` + invalid inputs: **10/10 PASSED**.
