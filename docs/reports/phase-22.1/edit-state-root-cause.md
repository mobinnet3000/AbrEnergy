# Phase 22.1 — Edit-State Root Cause Analysis

## Reported Issue
When clicking **"ویرایش اطلاعات"** on a saved calculation (`/fa/calculator?edit=<history_id>`), appliances such as Television and Refrigerator failed to render with their proper isometric representations and appeared as generic green boxes, and location/variant metadata was lost.

## Root Causes Identified
1. **Hardcoded `generic` Mapping in `calculator/page.tsx`:**
   - Lines 366-380 mapped every `hist.appliances` item with `icon: 'generic'`, `zone: 'living'`, `categorySlug: 'other'`, and `categoryName: ''`.
2. **Catalog Hydration Explicitly Disabled in Edit Mode:**
   - `loadCatalogData()` had `if (fetched.length > 0 && !editId)`, skipping catalog hydration whenever `editId` was present, and `getHistoryDetail(editId)` never hydrated against `catalogAppliances`.
3. **Missing Snapshot Enrichment in `CalculationHistoryDetailSerializer`:**
   - `CalculationHistory.appliances` only stored `{ is_custom, appliance_id, variant_id, name, power_w, quantity, usage_hours }`. If an appliance was later deactivated or deleted from the active catalog, the frontend had no `icon` or `category_slug` metadata.
4. **City / Province Not Restored:**
   - `hist.city` was never restored to `selectedProvinceId` / `selectedCityId` / `selectedCityData`, causing `resolvedCityName` to send `""` on recalculation.

## Resolution
- Added non-destructive catalog enrichment in `CalculationHistoryDetailSerializer.get_appliances()` (no DB migrations).
- Created `restoreAppliancesFromHistory()` in `applianceRepresentation.ts` to unify catalog matching, variant resolution, localization, and legacy snapshot handling.
- Updated `calculator/page.tsx` to restore appliances, quantities, hours, battery type, autonomy days, PSH, and city/province from `getHistoryDetail(editId)` + `catalogAppliances` without triggering any automatic calculation.
