# Phase 19.2 — Known Limitations & Structural Data Notes

1. **Failed Calculations & Completion Rate (`UNAVAILABLE`)**:
   - `CalculationHistory` only persists completed calculations; failed or abandoned calculation attempts are not stored in the database. Consequently `failed_calculations`, `completion_rate`, and `failed_calculations_series` remain explicitly `UNAVAILABLE`.
2. **Non-Nullable Numeric Columns in `CalculationHistory` (F-01 Note)**:
   - In `AbrEnergy/apps/calculator/models.py`, `daily_consumption`, `panel_capacity`, and `panel_count` have `null=False` database constraints, so DB-level `NULL` values cannot occur on those three fields without schema alteration. Both `overview/` and `geography/` filter `Q(<field>__gt=0)`, which excludes `0`, negative, and any hypothetical `NULL` values consistently.
3. **Standalone `EnergyCard` Without Linked `CalculationHistory` (`calculation=None`)**:
   - Because `EnergyCard.calculation` uses `on_delete=SET_NULL`, cards whose calculation was deleted (or created standalone) lack `system_type` and appliance snapshots. When filtering by `system_type`, `category_id`, or `appliance_id`, such unlinked cards are accurately excluded rather than guessed.
4. **Historical Snapshot `category_id` vs Catalog `Appliance.category`**:
   - Legacy `CalculationHistory` snapshots store `appliance_id` and `variant_id` without embedding `category_id`. When `category_id` is present on a snapshot item, it is used directly; otherwise category resolution maps via `Appliance.category` (`_build_appliance_category_map`), which reflects the current catalog category assignment for historical records that did not snapshot category metadata.
5. **E2E `NEXT_PUBLIC_API_URL` Build-Time Binding**:
   - Next.js bakes `NEXT_PUBLIC_API_URL` at build time and rewrites `request.nextUrl` host on middleware redirects; therefore E2E runs require matching origin hosts (`http://localhost:3019` with `http://localhost:8019/api/v1`) so `SameSite=Lax` HttpOnly cookies are sent on cross-port requests.
