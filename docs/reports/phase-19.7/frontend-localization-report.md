# Phase 19.7 — Frontend Localization Report

## 1. API Types (`abr-energy-frontend/src/api/calculator.ts`)
- Added `name_ar?: string` and `localized_name?: string` to `ApplianceCategoryItem`, `ApplianceVariantItem`, and `ApplianceItem` (plus `localized_category_name` and `localized_appliance_name`).
- Added `name_en?: string`, `name_ar?: string`, and `localized_name?: string` to `SolarPanelItem`.

## 2. Shared Localization Helpers (`abr-energy-frontend/src/components/calculator/catalog-i18n.ts`)
- `getLocalizedApplianceName(app, locale)`: prefers `app.name_ar` for Arabic, `app.name_en` for English, `app.name` for Persian, using deterministic fallback chains (`AR_APPLIANCE_BY_FA` -> `name_en` -> `name` for `ar`).
- `getLocalizedCategoryLabel(cat, effectiveCategory, locale)`: prefers `cat.name_ar` -> `AR_CATEGORY_BY_SLUG` -> `cat.name_en` -> `effectiveCategory` -> `cat.name` for `ar`.
- `getLocalizedVariantLabel(v, locale)`: prefers `v.name_ar` -> `v.name_en` -> `v.model_identifier` -> `${power_w}W` for `ar`.
- `getLocalizedSolarPanelName(panel, locale)`: new shared helper for `SolarPanelItem` across `fa`, `en`, and `ar`, preserving `model_name` (`AE-620M`, `AE-550M`).
- `getCatalogTranslationStatus(item)`: computes missing locales (`fa`, `en`, `ar`) and deterministic fallback previews for admin UIs.

## 3. Calculator & Admin UI Integration
- `abr-energy-frontend/src/app/[locale]/(public)/calculator/page.tsx`: updated solar panel selector `<SelectTrigger>` / `<SelectContent>` to use `getLocalizedSolarPanelName(p, locale)` while preserving `model_name` and `rated_power_w`.
- `abr-energy-frontend/src/components/calculator/ApplianceCatalogGrid.tsx` and `SelectedAppliancesList.tsx`: continue using the shared `catalog-i18n.ts` helpers, now automatically honoring `name_ar` from API records.
- RTL (`fa`, `ar`) and LTR (`en`) directionality preserved without hardcoding Persian labels in English/Arabic views.
