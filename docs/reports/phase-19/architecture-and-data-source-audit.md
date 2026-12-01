# Phase 19 — Architecture & Data Source Audit

## 1. Repository & Stack Overview
- **Backend**: Django 5.2 + Django REST Framework (`AbrEnergy/`)
  - Timezone: `Asia/Tehran` (`USE_TZ = True`)
  - Database: PostgreSQL (`abrenv_db` in dev/prod, `abrenv_test` in pytest)
  - Existing Excel library: `openpyxl 3.1.5`
- **Frontend**: Next.js 15 (App Router) + React 19 + TypeScript + Tailwind CSS v4 + Recharts 3.10 (`abr-energy-frontend/`)
  - Admin shell route prefix: `/[locale]/admin/...` (with `fa`, `en`, `ar` locales, RTL default)
  - Existing UI primitives: `KpiCard`, `ChartCard`, `ChartTooltip`, `PageHeader`, `EmptyState`, `ErrorState`, `TableLoading`

## 2. Data Source Matrix

| Domain | Model | Key Fields Used | Notes & Limitations |
| :--- | :--- | :--- | :--- |
| Calculations | `calculator.CalculationHistory` | `id`, `user`, `session_id`, `daily_consumption` (kWh/day), `city` (str), `irradiation` (PSH), `battery_type`, `system_type`, `panel_capacity` (kW), `panel_count`, `battery_capacity` (Ah), `appliances` (JSON), `autonomy_days`, `calculation_details` (JSON), `created_at` | Only completed/persisted calculations exist. Failed attempts are NOT stored. `city` is a free-text string, not an FK. |
| Appliances & Categories | `calculator.ApplianceCategory`, `calculator.Appliance`, `calculator.ApplianceVariant` | `id`, `name`, `name_en`, `category`, `is_active` | Used only to resolve category names for `appliance_id`s in snapshots. Power/hours come strictly from the historical snapshot in `CalculationHistory.appliances`. |
| Geography & Zoning | `calculator.Province`, `calculator.City`, `calculator.SolarZone` | `Province.name`, `City.name`, `City.name_en`, `City.province`, `City.zone`, `SolarZone.display_name`, `SolarZone.psh_value` | `CalculationHistory.city` is matched case-insensitively against `City.name` / `City.name_en`. Unmatched or empty cities are reported as `نامشخص` (Unspecified). Cities with `zone=None` are reported as `نامشخص / زون تاییدنشده`. |
| Solar Panels | `calculator.SolarPanel` | `model_name`, `name`, `brand`, `rated_power_w` | Historical panel selection is read from `CalculationHistory.calculation_details["solar"]["panel_model_name"]`. |
| Energy Cards | `calculator.EnergyCard` | `id`, `calculation`, `user`, `session_id`, `is_public`, `created_at` | Only aggregate counts (`created`, `public`) are used. PII (`phone_number`, `display_name`, consents) is never exposed. |
| Users | `users.User` | `id`, `role`, `is_active`, `created_at` | Used for RBAC and counting distinct registered calculator users (`user_id` on `CalculationHistory`). Never exposed in tables/exports. |
| Audit Logging | `core.ActivityLog` | `user`, `action`, `model_name`, `object_id`, `changes`, `created_at` | Records Excel export events (`AnalyticsExport`) without storing PII. |

## 3. Permission Matrix

| Role | View Analytics (`/admin/analytics` & APIs) | Export Excel (`/export/`) | Notes |
| :--- | :---: | :---: | :--- |
| `super_admin` | Yes | Yes | Full read-only analytics + export |
| `website_admin` | Yes | Yes | Full read-only analytics + export |
| `analyst` | Yes | Yes | Read-only analytics + export |
| `engineer` | Yes | Yes | Read-only analytics + export |
| `content_manager` | No (403) | No (403) | Denied server-side |
| `product_manager` | No (403) | No (403) | Denied server-side |
| `support_manager` | No (403) | No (403) | Denied server-side |
| `seo_manager` | No (403) | No (403) | Denied server-side |
| `customer` | No (403) | No (403) | Denied server-side |
| Anonymous | No (401) | No (401) | Denied server-side |

## 4. Query Strategy
1. **Database-side Filtering & Aggregation**: Date ranges (converted to `Asia/Tehran` bounds), `system_type`, `battery_type`, `city`/`province`/`zone` (via resolved city names), and `panel_model` are applied in SQL `WHERE` clauses.
2. **Indexes**: Add DB indexes on `CalculationHistory(created_at)`, `CalculationHistory(city)`, `CalculationHistory(system_type)`, `CalculationHistory(battery_type)`, and `EnergyCard(created_at)`.
3. **Single-pass JSON Snapshot Processing**: For `appliances/` and `capacity/` endpoints that inspect `appliances` / `calculation_details` JSONFields, use `.values_list(...)` or `.only(...)` with `iterator(chunk_size=1000)` to avoid loading full ORM models or N+1 queries. Preload `Appliance -> Category` and `City -> Province, Zone` into O(1) lookup dicts per request.
4. **Pagination & Export Streaming**: `calculations/` uses DRF `StandardPagination` (20/page, max 100). `export/` uses `openpyxl.Workbook(write_only=True)` with row cap (`MAX_EXPORT_ROWS = 10000`) and rate limiting (`10/minute`).

## 5. Historical Data Limitations
1. **Failed Calculations**: `CalculationHistory` only records successful calculations (`save_history=True` for `/calculate/` or all `/off-grid/`). Failed validation or aborted client sessions are not persisted in the DB; therefore `failed_calculations` and `completion_rate` are explicitly reported as `UNAVAILABLE`.
2. **Legacy `/off-grid/` Records**: Records created via the legacy `off-grid/` endpoint have `appliances = []` and `calculation_details = {}`. They are included in overall KPIs, trends, and geography, and transparently excluded from appliance-snapshot and panel-model breakdowns (with `records_without_snapshot` count reported).
3. **City Free-Text Matching**: Because `CalculationHistory.city` is a string, historical typos or custom strings that do not match `City.name` or `City.name_en` are grouped under `نامشخص` rather than guessed.
