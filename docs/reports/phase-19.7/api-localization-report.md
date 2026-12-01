# Phase 19.7 — API Localization Report

## 1. Locale Resolution (`AbrEnergy/apps/calculator/catalog_i18n.py`)
`resolve_request_locale(request, default="fa")` resolves the effective locale (`fa`, `en`, `ar`) using:
1. Query parameter `?lang=` or `?locale=`
2. `Accept-Language` HTTP header (supports subtags like `ar-SA`, `en-US`, `fa-IR` and quality weights `;q=...`)
3. Default `"fa"`

## 2. Deterministic Fallback Chains
`resolve_localized_name(obj, locale, extra_fallbacks=())` strips whitespace and selects the first non-empty value:
- `fa`: `name` → `name_en` → `name_ar`
- `en`: `name_en` → `name` → `name_ar`
- `ar`: `name_ar` → `name_en` → `name`
- `ApplianceVariantSerializer`: appends `model_identifier` as final fallback.
- `SolarPanelSerializer`: appends `model_name` as final fallback.

## 3. Serializer & View Updates
- `AbrEnergy/apps/calculator/api/v1/serializers/catalog.py`:
  - Added `LocalizedCatalogSerializerMixin` providing `localized_name`, `allow_null=True` / `allow_blank=True` for `name_en` and `name_ar`, and whitespace/null normalization to `""` on write.
  - Updated `ApplianceCategorySerializer`, `ApplianceVariantSerializer` (also adds `localized_appliance_name`), `ApplianceSerializer` (also adds `localized_category_name`), and `SolarPanelSerializer`.
  - All original fields (`name`, `name_en`, `name_ar`) remain in API responses for backward compatibility and admin editing.
- `AbrEnergy/apps/calculator/api/v1/views/catalog.py`:
  - Passed `context={"request": request}` in `public_appliances_catalog`, `public_categories_list`, and `public_panels_list`.
  - Added `name_ar` (and `name_en` for `AdminSolarPanelListCreateView`) to `search_fields` in admin catalog endpoints.
