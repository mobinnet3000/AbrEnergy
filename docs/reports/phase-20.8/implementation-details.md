# Phase 20.8 — Implementation Details (Security, Privacy & Access Control)

## 1. Security Hardening Applied
1. **Atomic Catalog `destroy` & Child Variant History Protection (`AbrEnergy/apps/calculator/api/v1/views/catalog.py`)**:
   - Imported `transaction` from `django.db`.
   - `AdminApplianceDetailView.destroy`: checks `CalculationHistory` against both `instance.id` and `instance.variants.values_list("id", flat=True)` inside `with transaction.atomic():` before allowing deletion (returning `409 Conflict` if referenced).
   - `AdminApplianceVariantDetailView.destroy`, `AdminApplianceCategoryDetailView.destroy`, and `AdminSolarPanelDetailView.destroy`: wrapped reference check + `super().destroy(...)` inside `with transaction.atomic():`.

2. **Expanded RBAC & Hardening Tests**:
   - `AbrEnergy/apps/calculator/tests/test_phase20_4_catalog_admin.py` (`TestPhase208CatalogHardeningAndRBAC`):
     - `test_appliance_delete_blocked_when_only_child_variant_in_history`
     - `test_product_manager_can_manage_categories_and_achievements`
     - `test_analyst_cannot_put_patch_delete_catalog_or_achievements`
   - `abr-energy-frontend/src/lib/admin-permissions.test.ts`:
     - Added explicit assertions for `canManageCalculatorCatalog` and `canManageZoning` across `super_admin`, `website_admin`, `engineer`, `product_manager`, `analyst`, and `customer`.

## 2. Migration Safety Audit (Not Executed)
- `users/migrations/0003_user_token_version.py`: Additive `PositiveIntegerField(default=1)` on `User`; depends on `('users', '0002_alter_user_role')`; reversible.
- `calculator/migrations/0011_phase19_analytics_indexes.py`: Index-only (5 indexes on `CalculationHistory` and `EnergyCard`); depends on `('calculator', '0010_anonymoussession')` and `AUTH_USER_MODEL`; reversible.
- `calculator/migrations/0012_phase19_7_catalog_multilingual_names.py`: Additive `CharField(blank=True, default='')` (5 columns across `Appliance`, `ApplianceCategory`, `ApplianceVariant`, `SolarPanel`); depends on `('calculator', '0011_phase19_analytics_indexes')`; reversible.
