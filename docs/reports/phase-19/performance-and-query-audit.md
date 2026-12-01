# Phase 19 — Performance & Query Audit

## Database Indexes Added
Migration: `AbrEnergy/apps/calculator/migrations/0011_phase19_analytics_indexes.py`
- `calchist_created_at_idx` on `CalculationHistory(-created_at)`
- `calchist_city_idx` on `CalculationHistory(city)`
- `calchist_sys_type_idx` on `CalculationHistory(system_type)`
- `calchist_bat_type_idx` on `CalculationHistory(battery_type)`
- `energycard_created_at_idx` on `EnergyCard(-created_at)`

## Query Optimization & N+1 Prevention
- **Overview**: Single `.aggregate(...)` on `CalculationHistory` and single `.aggregate(...)` on `EnergyCard` (plus 2 more only when date comparison is active).
- **Geography**: Single `.values("city").annotate(...)` DB aggregation + 1 `City.objects.select_related("province", "zone")` lookup. Verified `<= 5` queries in `test_no_n_plus_1_on_overview_and_geography`.
- **Trends**: DB-level `TruncDate` / `TruncWeek` / `TruncMonth` with `tzinfo=ZoneInfo("Asia/Tehran")`.
- **Appliances & Capacity**: Uses `.values_list(...).iterator(chunk_size=1000)` to avoid instantiating full Django ORM model instances.
- **Calculations Table**: Uses `.only(...)` + DRF `StandardPagination` (default 20/page, max 100).
