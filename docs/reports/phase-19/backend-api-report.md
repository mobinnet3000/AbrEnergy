# Phase 19 — Backend API Report

## Endpoints Implemented (`/api/v1/admin/analytics/`)

All endpoints enforce `permissions.IsAuthenticated` + `IsAnalyticsViewer` (`super_admin`, `website_admin`, `analyst`, `engineer`) and return HTTP `401` for anonymous requests and `403` for unauthorized roles.

| Method | Endpoint | Purpose | Query Parameters |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/admin/analytics/overview/` | 12 KPIs + previous-period comparison + `UNAVAILABLE` reasons | Shared filters |
| `GET` | `/api/v1/admin/analytics/trends/` | Time-series trends in `Asia/Tehran` with provable zero-fill | Shared filters + `granularity` (`daily`, `weekly`, `monthly`) |
| `GET` | `/api/v1/admin/analytics/appliances/` | Top appliances, variant usage, category share from historical snapshots | Shared filters |
| `GET` | `/api/v1/admin/analytics/geography/` | Breakdown by Province, City, and SolarZone (`نامشخص` for unresolved) | Shared filters |
| `GET` | `/api/v1/admin/analytics/capacity/` | PV, panel count, battery, voltage, and panel model distributions | Shared filters |
| `GET` | `/api/v1/admin/analytics/calculations/` | Paginated, sortable, PII-free calculation table | Shared filters + `page`, `page_size`, `ordering` |
| `GET` | `/api/v1/admin/analytics/export/` | Streaming `.xlsx` export (rate-limited `10/minute` + `ActivityLog`) | Shared filters |
| `GET` | `/api/v1/admin/analytics/filters/` | Active provinces, cities, zones, categories, appliances, panel models | None |

## Shared Filter Validation (`parse_analytics_filters`)
- `start_date`, `end_date` (`YYYY-MM-DD`, `Asia/Tehran` day bounds; rejects `start_date > end_date` with HTTP `400`).
- `province_id`, `city_id`, `zone_id`, `category_id`, `appliance_id` (UUID format validated; HTTP `400` on malformed UUID).
- `system_type`, `battery_type`, `status` (`all`, `success`, `failed`) validated against allowed enums.
- All active filters are combined with logical `AND`.
