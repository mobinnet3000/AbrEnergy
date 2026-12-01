# Phase 19.7 — Changed Files

## Backend (`AbrEnergy/`)
### Modified
- `AbrEnergy/apps/calculator/models.py` — Added `name_ar` to `ApplianceCategory`, `Appliance`, `ApplianceVariant`, `SolarPanel`, and `name_en` to `SolarPanel`.
- `AbrEnergy/apps/calculator/api/v1/serializers/catalog.py` — Added `LocalizedCatalogSerializerMixin`, `localized_name`, `localized_category_name`, `localized_appliance_name`, `name_ar`, and `name_en` (for `SolarPanel`), plus null/whitespace normalization on write.
- `AbrEnergy/apps/calculator/api/v1/views/catalog.py` — Passed `request` serializer context in public catalog views and added `name_ar` / `name_en` to admin `search_fields`.
- `AbrEnergy/apps/calculator/admin.py` — Exposed `name_ar` (and `name_en` for `SolarPanel`) in Django Admin classes and inline.

### Created
- `AbrEnergy/apps/calculator/catalog_i18n.py` — Deterministic locale resolution (`?lang=`, `?locale=`, `Accept-Language`) and fallback chains.
- `AbrEnergy/apps/calculator/migrations/0012_phase19_7_catalog_multilingual_names.py` — Additive `AddField` migration for the 5 new localized name columns.
- `AbrEnergy/apps/calculator/tests/test_phase19_7_catalog_localization.py` — Unit, API locale, fallback, and admin translation tests.

## Frontend (`abr-energy-frontend/`)
### Modified
- `abr-energy-frontend/src/api/calculator.ts` — Added `name_ar`, `name_en` (on `SolarPanelItem`), and `localized_*` fields to TypeScript interfaces.
- `abr-energy-frontend/src/components/calculator/catalog-i18n.ts` — Added `name_ar` resolution, `getLocalizedSolarPanelName`, and `getCatalogTranslationStatus`.
- `abr-energy-frontend/src/app/[locale]/(public)/calculator/page.tsx` — Integrated `getLocalizedSolarPanelName` in the solar panel selector.
- `abr-energy-frontend/src/app/[locale]/admin/appliances/page.tsx` — Exposed `name_ar` for appliances and `name_en` / `name_ar` for variants, plus missing-translation badges and fallback preview.
- `abr-energy-frontend/src/app/[locale]/admin/panels/page.tsx` — Exposed `name_en` and `name_ar` for solar panels, plus missing-translation badges and fallback preview.

### Created
- `abr-energy-frontend/src/components/calculator/AdminTranslationStatusBadge.tsx` — Reusable missing-translation badge and fallback preview component.
- `abr-energy-frontend/src/__tests__/calculator/phase-19-7-catalog-localization.test.tsx` — Frontend localization, fallback, and admin editing tests.

## Reports (`docs/reports/phase-19.7/`)
- `final-report-fa.md`
- `catalog-localization-audit.md`
- `data-model-changes.md`
- `migration-safety-report.md`
- `api-localization-report.md`
- `frontend-localization-report.md`
- `admin-translation-management.md`
- `test-results.md`
- `changed-files.md`
- `remaining-blockers.md`
- `evidence/README.md`
