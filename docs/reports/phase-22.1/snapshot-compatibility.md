# Phase 22.1 — Snapshot Compatibility Report

## Handled Snapshot Cases

1. **Active Catalog Appliance + Variant:**
   - Matched by `appliance_id` and `variant_id`. Localized name, category, variant, `icon`, `zone`, `min_hours`, and `max_hours` are restored while preserving exact snapshot `quantity`, `usage_hours`, and `power_w`.
2. **Inactive or Deleted Catalog Appliance / Variant:**
   - `CalculationHistoryDetailSerializer` still resolves `icon`, `category_slug`, and `catalog_is_active: false` if the row exists in DB, or marks `catalog_is_active: false` if deleted.
   - `restoreAppliancesFromHistory()` preserves its visual representation and marks `isLegacySnapshot: true` and `custom_power_allowed: true` so it can be displayed, edited, and recalculated without 400 validation errors or silent conversion to another appliance.
3. **Custom User Appliance (`is_custom: true`):**
   - Preserves `power_w`, `quantity`, `usage_hours`, and resolves an appropriate isometric representation via `resolveApplianceRepresentation`.
4. **Pre-Catalog / Legacy Snapshots (missing `appliance_id`, `icon`, `category_slug`):**
   - Handled safely by both backend serializer (`_parse_uuid` guard) and frontend `restoreAppliancesFromHistory` (multilingual keyword fallback + generic fallback).
