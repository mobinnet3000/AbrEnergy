# Phase 19 — Excel Export Report

## Implementation (`AbrEnergy/apps/calculator/analytics_excel.py`)
- **Library**: Existing `openpyxl 3.1.5` (no new dependencies added).
- **Memory Efficiency**: Uses `openpyxl.Workbook(write_only=True)` + `.iterator(chunk_size=1000)` to stream rows with low memory footprint.
- **Row Limit**: Capped at `MAX_EXPORT_ROWS = 10000` with truncation status recorded in `Metadata`.
- **Rate Limiting**: `AnalyticsExportRateThrottle` (`10/minute` per user).
- **Audit Logging**: Every export logs an entry in `core.ActivityLog` (`model_name="AnalyticsExport"`, `action="create"`, `changes={"filters": ...}`).

## Workbook Sheets (6 Sheets)
1. `Executive Summary` — All 12 KPIs, status (`AVAILABLE`/`UNAVAILABLE`), values, units, previous values, deltas, and notes.
2. `Calculations` — Filtered calculation rows in `Asia/Tehran` timezone with explicit units and zero PII.
3. `Appliance Usage` — Snapshot-based appliance usage counts, average daily hours, total Wh, and energy share %.
4. `Geographic Analysis` — Province and city aggregations with `zone_status` (`VERIFIED` / `UNRESOLVED`).
5. `System Capacity` — Distributions for PV capacity, panel count, battery capacity, system voltage, panel model, system type, and battery type.
6. `Metadata` — Generation timestamp (`Asia/Tehran`), timezone, exported row count, snapshot coverage, and all active filters.

## Formula Injection Protection
- `sanitize_excel_cell()` prefixes `'` to any string starting with `=`, `+`, `-`, `@`, `\t`, or `\r` (verified by unit & integration tests with `=SUM(A1:A2)`).
