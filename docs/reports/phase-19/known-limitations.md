# Phase 19 — Known Limitations & Data Gaps

1. **Failed Calculations & Completion Rate (`UNAVAILABLE`)**
   - `CalculationHistory` only persists completed calculations (`save_history=True` in `/calculate/` or `/off-grid/`).
   - Failed validation attempts or abandoned client sessions are not stored in any database table or `ActivityLog`.
   - Accordingly, `failed_calculations` and `completion_rate` are explicitly reported as `UNAVAILABLE` in both the API and UI, and no synthetic denominator is fabricated.

2. **Legacy `/off-grid/` Records Without Appliance Snapshots**
   - Calculations created via the legacy `/off-grid/` endpoint store `appliances = []` and `calculation_details = {}`.
   - They are included in overall KPIs, trends, and geography, and transparently excluded from appliance-snapshot and panel-model breakdowns (`snapshot_coverage.records_without_snapshot` is reported).

3. **Free-Text City Matching**
   - `CalculationHistory.city` is a free-text `CharField`, not a foreign key to `City`.
   - Records with blank or unrecognized city strings are grouped under `نامشخص` (`is_unknown: true`), and cities without a verified `SolarZone` (`zone=None`) are grouped under `نامشخص / زون تاییدنشده` without guessing.

4. **Items Requiring Project Owner Confirmation**
   - Whether to persist failed calculation attempts in a future phase so `completion_rate` becomes computable.
   - Whether to migrate `CalculationHistory.city` to an optional `City` FK in a future schema phase.
