# Scope B — Calculator Multilingual Validation (`fa` / `en` / `ar`)

## Translation Dictionary Parity
All three locale dictionaries (`abr-energy-frontend/locales/fa.json`, `en.json`, `ar.json`) maintain 100% key parity across `calculator`, `dashboard`, `energy_card`, and `gamification`, verified automatically in Vitest (`phase-19-4-remediation.test.tsx`). Missing `admin` keys for `/admin/achievements` (`admin.col_code`, `admin.col_title_localized`, `admin.col_points`, `admin.col_order`, `admin.col_active`, `admin.col_actions`, plus form labels) were also added across all three locales. Note: pre-existing unrelated keys inside the broader `admin` namespace from earlier phases were left untouched outside scope.

## Localized Components
- `src/app/[locale]/(public)/calculator/page.tsx`: Localized page banners, formula notices, scenario comparison buttons/descriptions, catalog/builder headings and item badges, quick-add placeholders/labels/errors, city/province/zone/tilt labels, custom PSH override indicator, solar panel hints, battery chemistry options, 10-point summary, step-by-step explanations, engineering boundaries, and pre-calculation placeholder.
- `src/components/calculator/isometric/IsometricBuilding.tsx` & `IsometricApplianceSvgs.tsx`: Localized SVG header, day/night toggle titles, rooftop labels, room zone titles, tooltip metrics, and screen-reader table headers.
- `src/components/calculator/LiveEnergySummary.tsx`, `SelectedAppliancesList.tsx`, `ApplianceCatalogGrid.tsx`, `CustomApplianceDialog.tsx`: Eliminated all hardcoded Persian strings, tooltip fallbacks, validation toasts, and hardcoded RTL attributes (replaced with `dir={isRTL ? 'rtl' : 'ltr'}`).
- `src/components/calculator/catalog-i18n.ts`: Shared helper preventing Persian database fallback strings on `/en/calculator` and `/ar/calculator` by mapping known seeded categories/appliances for `ar`, using `name_en` when present, and falling back to `model_identifier` or wattage for unlocalized catalog variants.
- `src/app/[locale]/admin/achievements/page.tsx`: Localized table column headers, status badges, and rule notice.

## RTL/LTR & Zero-Leak Verification
- **Vitest (`phase-19-4-remediation.test.tsx`)**: Asserted EN (`dir="ltr"`, zero RTL section wrappers, zero Persian-specific characters `[پچژگیک]`) and AR (`dir="rtl"`, zero Persian-specific characters `[پچژگی]`).
- **Playwright E2E (`phase-19-4-calculator-e2e.spec.ts` Test 02)**: Live rendering checks against seeded backend confirmed `dir="ltr"` on `/en/calculator` and `dir="rtl"` on `/ar/calculator` with zero leaked Persian characters in `<main>` (`03-en-calculator-desktop.png`, `04-ar-calculator-desktop.png`).

## Remaining Schema Gap (Documented)
Database catalog models (`Appliance`, `ApplianceCategory`, `ApplianceVariant`, `SolarPanel`, `Province`, `City`) do not currently define `_ar` columns. On `/ar/calculator`, seeded appliances and categories are localized cleanly via frontend slug/name mapping, while newly admin-created custom items without Arabic database columns fall back to `name_en` or technical model identifiers rather than Persian text.
