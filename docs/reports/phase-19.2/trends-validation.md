# Phase 19.2 — Trends (`new_calculator_users`) Validation Report

## 1. Exact Metric Definition
In `get_trends_analytics(filters, granularity)`:
> A registered user (`user_id IS NOT NULL`) is counted in `new_calculator_users` for time bucket `B` under filter set `F` **if and only if** their **global first-ever calculation** across all `CalculationHistory` records falls inside bucket `B` **and** matches all active filters in `F` (`calc_qs = get_filtered_calculations_qs(filters)`).

### Why This Is Honest & Accurate
- A user's true acquisition/first-calculation timestamp is determined globally (`order_by("user_id", "created_at", "id").distinct("user_id")` on PostgreSQL, with deterministic Python fallback for non-PostgreSQL backends), never by taking `Min(created_at)` inside an already-filtered subset.
- Therefore, a user who first calculated in Shiraz (or using `off_grid`) and later calculated in Tehran (or using `hybrid`) is **not** falsely counted as a "new user" when filtering `city=Tehran` or `system_type=hybrid`.
- Anonymous calculations (`user=None`) are excluded from `new_calculator_users`.
- `daily`, `weekly`, and `monthly` granularities all use the identical `trunc_fn("created_at")` in `Asia/Tehran` timezone as `calculations` and `energy_cards_created`.

## 2. Verified Scenarios (`TestF04TrendsNewUsersFilters`)

| Scenario | Filter Applied | Expected | Observed | Status |
| :--- | :--- | :---: | :---: | :---: |
| 1. New user, first calc in range & matches all filters (`u_new_match`) | Full 10-filter AND (`Tehran`, `hybrid`, `cooling`, `AC`, `AE-620M`, `lithium`, `d_cur`) | `1` | `1` | **PASS** |
| 2. Returning user, first calc before `start_date`, second calc matching in range (`u_old`) | `start_date=d_cur` + matching filters | Excluded (`0`) | `0` | **PASS** |
| 3. New user, first calc in range but `off_grid` (`u_new_nonmatch`) | `system_type=hybrid` | Excluded (`0`) | `0` | **PASS** |
| 4. User with earlier calc in Shiraz, later calc in Tehran (`u_other_city`) | `province_id=Tehran` / `city_id=Tehran` / `zone_id=zone_1` | Excluded (`0`) | `0` | **PASS** |
| 5. User with earlier calc in `off_grid`, later calc in `hybrid` (`u_other_sys`) | `system_type=hybrid` | Excluded (`0`) | `0` | **PASS** |
| 6. Anonymous session calculation (`user=None`) | All tested filters | Excluded (`0`) | `0` | **PASS** |
| 7. Non-matching `battery_type=lead_acid` | `battery_type=lead_acid` | `0` | `0` | **PASS** |
| 8. Granularities (`daily`, `weekly`, `monthly`) | All filter cases above | Identical totals | Identical totals | **PASS** |
