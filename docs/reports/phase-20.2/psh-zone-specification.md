# Phase 20.2 — Official PSH Zone Specification

## 1. Implemented 4-Zone Classification & Visual Identity (Owner Confirmation Required for Colors/Names)
| Zone | Code | Persian | English | Arabic (Fallback) | Threshold Rule | Implemented Color | Representative Display PSH |
|---|---|---|---|---|---|---|---|
| 1 | `zone_1` | پرتو | Ray | پرتو (Persian proper name fallback) | `PSH < 5.5` | `#2EC4B6` | `5.00` |
| 2 | `zone_2` | شعله | Flare | شعله (Persian proper name fallback) | `5.5 <= PSH < 6.0` | `#3AB6FF` | `5.75` |
| 3 | `zone_3` | تابان | Taban | تابان (Persian proper name fallback) | `6.0 <= PSH <= 6.5` | `#FF006E` | `6.25` |
| 4 | `zone_4` | خورشیدی | Khorshidi | خورشیدی (Persian proper name fallback) | `PSH > 6.5` | `#FB5607` | `6.75` |

> **Closure Review Visual Reference Note (2026-12-02):** Visual inspection of the original owner reference images (`E:\Ilia Jamali\prog\abar\calculator\1.jpg`–`7.jpg`) confirmed they contain **no HEX color codes** and **no zone names** (`پرتو`, `شعله`, `تابان`; only `زون بندی کشور -> ۴ تا ۶ زون` in `6.jpg` and the header `خورشیدی` in `7.jpg`). Previously, `seed_calculator_foundation.py` used `#10B981`, `#3B82F6`, `#F59E0B`, `#EF4444`. Explicit owner approval is required for the implemented `#2EC4B6`, `#3AB6FF`, `#FF006E`, `#FB5607` palette and zone names.

## 2. Separation of Concerns
1. **Classification Thresholds**: Determine zone membership using exact `Decimal` comparisons (`< 5.5`, `[5.5, 6.0)`, `[6.0, 6.5]`, `> 6.5`).
2. **Representative Zone `psh_value`**: Stored on `SolarZone` strictly for admin/UI reference (distinct values `5.00`, `5.75`, `6.25`, `6.75` — fixing the historical duplicate `6.50` in `seed_calculator_foundation.py`).
3. **City `psh`**: Individual city PSH values from `Iran-Cities - PSH.xlsx` remain authoritative for PV sizing (`P = E / (PSH * 0.76)`).
