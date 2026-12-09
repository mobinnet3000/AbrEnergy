# Phase 20.3 — Admin and API Validation

## 1. Pagination & Dataset Access
- `AdminCityListCreateView` uses `StandardPagination` (`page_size=20`, `page_size_query_param="page_size"`, `max_page_size=100`).
- Verified against the full 1,123-city dataset in isolated tests:
  - `page=1&page_size=100` returns `count=1123` and `100` results.
  - `page=12&page_size=100` returns the remaining `23` results.
- `AdminProvinceListView` has `pagination_class = None` (returns all 31 provinces).
- `public_cities_list` returns all active cities filtered by `province_id`, `province`, `zone_id`, `zone_code`, or `search` with deterministic ordering `("province__name", "name", "id")`.

## 2. Filtering, Search & Ordering
- `AdminCityListCreateView` supports `filterset_fields = ["province", "zone", "is_active"]`, `unassigned_zone=true`, `search` (`name`, `name_en`, `province__name`), and `ordering = ["province__name", "name", "id"]`.
- Verified `zone` filtering returns exact counts (e.g. `511` for `zone_3`).
