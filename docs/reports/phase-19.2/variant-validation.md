# Phase 19.2 — Variant Counting Validation Report

## 1. Root Cause & Fix (`get_appliances_analytics`)
- **Previous behavior**: `variant_stats[vid_str]["usage_count"]` incremented on every entry in a calculation's `appliances` list, so duplicate entries of the same `variant_id` inside one calculation inflated `usage_count`.
- **Fix**: Added `seen_variants_in_calc = set()` per calculation record, matching `seen_apps_in_calc` and `seen_cats_in_calc`. `usage_count` increments only when `vid_str not in seen_variants_in_calc`.

## 2. Separation of Concepts Preserved
1. **Distinct Calculations (`usage_count`)**: Counts each calculation at most once per variant (`seen_variants_in_calc`).
2. **Total Units (`app_stats[].total_quantity`)**: Sums `quantity` across all entries without skipping duplicate variant lines.
3. **Total Energy (`variant_stats[].total_energy_wh`, `app_stats[].total_energy_wh`)**: Sums `energy_wh` (or `power_w * quantity * usage_hours`) across all entries without skipping duplicate variant lines.

## 3. Verification (`TestF05VariantDoubleCounting`)
- Fixture:
  - Calculation 1: 2 entries of `var` (`qty=1, 1000W, 1h -> 1000 Wh` + `qty=2, 1000W, 0.5h -> 1000 Wh`)
  - Calculation 2: 1 entry of `var` (`qty=1, 1000W, 1h -> 1000 Wh`)
- Observed API output (`/api/v1/admin/analytics/appliances/`):
  - `variant_usage[0].usage_count == 2` (was `3` before fix)
  - `variant_usage[0].total_energy_wh == 3000.0`
  - `top_appliances[0].usage_count == 2`
  - `top_appliances[0].total_quantity == 4`
  - `top_appliances[0].total_energy_wh == 3000.0`
