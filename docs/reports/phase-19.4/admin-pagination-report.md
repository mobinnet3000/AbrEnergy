# Scope A — Admin Pagination & Catalog Management Report

## Problem Resolved
Phase 19.3 identified that backend `StandardPagination` enforces `PAGE_SIZE = 20`, while `/admin/zones`, `/admin/appliances`, and `/admin/panels` previously fetched only page 1 (or relied on client-side filtering), hiding records beyond the first 20 items — including the majority of the 1,123 seeded cities.

## Implementation Summary

### Backend (`AbrEnergy/apps/calculator/api/v1/views/catalog.py`)
- Added deterministic `"id"` secondary ordering on:
  - `AdminApplianceListCreateView` (`ordering = ["display_order", "name", "id"]`)
  - `AdminSolarZoneListCreateView` (`ordering = ["display_order", "code", "id"]`)
  - `AdminCityListCreateView` (`ordering = ["province__name", "name", "id"]`)
  - `AdminSolarPanelListCreateView` (`ordering = ["display_order", "-is_default", "name", "id"]`)

### Frontend Admin Pages
- `/admin/zones` (`abr-energy-frontend/src/app/[locale]/admin/zones/page.tsx`):
  - Uses server-driven `page`, debounced `search` (`useDebouncedValue`), `province_id`, and `zone_id` query parameters.
  - Displays backend `count` totals, Next/Previous page controls, empty/loading/error states with retry, and resets `page` to `1` whenever filters or search change.
- `/admin/appliances` (`abr-energy-frontend/src/app/[locale]/admin/appliances/page.tsx`):
  - Uses server-driven `page`, debounced `search`, category/status/completeness filters, and derives `currentApplianceForVariants` dynamically so variant edits stay in sync.
- `/admin/panels` (`abr-energy-frontend/src/app/[locale]/admin/panels/page.tsx`):
  - Uses server-driven `page`, debounced `search`, `is_active`, and `is_default` query filters with page controls reflecting backend `count`.

## Verification Results
- **Backend pytest (`TestAdminCatalogPagination194`)**: Verified non-overlapping page 1 (`20` items) and page 2 (`>= 4` items) and cross-page search (`City-24`, `AE-T23`) across 25+ seeded cities, appliances, and solar panels (`apps/calculator/tests/test_phase19_4_remediation.py`).
- **Frontend Vitest**: All 13 existing tests in `zones-crud.test.tsx`, `appliances-crud.test.tsx`, and `panels-crud.test.tsx` pass cleanly with paginated `{ count, results }` responses and raw-array compatibility.
- **Playwright E2E (`phase-19-4-calculator-e2e.spec.ts` Test 05)**: Verified against isolated `abrenv_test` database (`25` cities, `33` appliances, `26` panels) that cross-page search on `/en/admin/zones` (`City-24`), `/en/admin/appliances` (`Appliance-23`), and `/en/admin/panels` (`AE-E2E-23`) reaches records beyond page 1.
- City-to-zone assignments and PSH values remain completely unmodified.
