# Chart Data Source Inventory — Phase 12.41

| Component | Endpoint / Hook | Real Fields Used | Fabricated Data? |
|---|---|---|---|
| `ContentInventoryChart` | `GET /api/v1/admin/dashboard/overview/` (`useAdminDashboardOverview`) | `products.{published,draft,archived}`, `product_categories.{active,inactive}`, `articles.{published,draft,scheduled}`, `services.{active,inactive}`, `projects.{total,featured}` | None (0) |
| `StatusDonutChart` (Products) | `GET /api/v1/admin/dashboard/overview/` (`useAdminDashboardOverview`) | `products.published`, `products.draft`, `products.archived` | None (0) |
| `StatusDonutChart` (Articles) | `GET /api/v1/admin/dashboard/overview/` (`useAdminDashboardOverview`) | `articles.published`, `articles.draft`, `articles.scheduled` | None (0) |
| `ContentHealthChart` | `GET /api/v1/admin/dashboard/overview/` (`useAdminDashboardOverview`) | `products.{total,without_image,without_document,without_seo_title}`, `articles.{total,without_cover}` | None (0) |
| `MediaInventoryChart` | `GET /api/v1/admin/dashboard/overview/` (`useAdminDashboardOverview`) | `media.{images,documents}`, `gallery.images`, `documents.total` | None (0) |
| `CustomerCalculationsChart` | `GET /api/v1/calculator/history/` (`useCalcHistory`) | `results[].{created_at,city,daily_consumption,roi_years}` | None (0) |
| `StatusDonutChart` (Customer System Types) | `GET /api/v1/calculator/history/` (`useCalcHistory`) | Grouped count of `results[].system_type` | None (0) |
