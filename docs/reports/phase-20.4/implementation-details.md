# Phase 20.4 — Implementation Details

## Modified Files
1. `AbrEnergy/apps/calculator/api/v1/views/catalog.py`
   - Added `IsCalculatorCatalogAdmin` permission class (`super_admin`, `website_admin`, `engineer`, `product_manager` full CRUD; `analyst` read-only).
   - Applied `IsCalculatorCatalogAdmin` to Appliance, ApplianceVariant, ApplianceCategory, and SolarPanel admin views/endpoints while keeping `IsCalculatorAdmin` (without `product_manager`) on SolarZone, Province, and City endpoints.
   - Overrode `destroy()` on `AdminApplianceDetailView`, `AdminApplianceVariantDetailView`, `AdminApplianceCategoryDetailView`, and `AdminSolarPanelDetailView` to block physical deletion (`409 Conflict`) when referenced in `CalculationHistory`.
2. `AbrEnergy/apps/calculator/api/v1/views/energy_card.py`
   - Updated `AdminAchievementListCreateView` and `AdminAchievementDetailView` to use `IsCalculatorCatalogAdmin`.
3. `AbrEnergy/apps/calculator/api/v1/serializers/catalog.py`
   - Updated `ApplianceCategorySerializer.get_appliances_count` to read `annotated_appliances_count` when present before falling back to `obj.appliances.count()`.
4. `abr-energy-frontend/src/app/[locale]/admin/appliances/page.tsx`
   - Updated `deleteApplianceMutation.onError` and `deleteVariantMutation.onError` to display `err.response.data.detail` when returned by the backend.

## New Tests
- `AbrEnergy/apps/calculator/tests/test_phase20_4_catalog_admin.py`
  - `TestPhase204CatalogRBAC` (2 tests)
  - `TestPhase204CatalogDeleteProtectionAndPagination` (2 tests)
  - `TestPhase204CustomApplianceIsolation` (1 test)
