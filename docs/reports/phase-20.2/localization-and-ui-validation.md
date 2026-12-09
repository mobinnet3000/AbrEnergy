# Phase 20.2 — Localization and UI Validation

## 1. API & Frontend Localization (`fa` / `en` / `ar`)
- `SolarZoneSerializer` now exposes `name_en`, `name_ar`, and `classification_rule`.
- `CitySerializer` now exposes `zone_code`, `zone_name_en`, and `zone_name_ar` alongside `zone_name`, `zone_color`, and `zone_psh`.
- `abr-energy-frontend/src/lib/psh-zones.ts` provides `getLocalizedZoneName()` and `getOfficialZoneColor()` for `fa`, `en`, and `ar`.
- `abr-energy-frontend/src/app/[locale]/(public)/calculator/page.tsx` displays localized official zone names and colors for the selected city, and preserves `t('calculator.no_official_zone')` for unassigned cities.
- `abr-energy-frontend/src/app/[locale]/admin/zones/page.tsx` uses official zone colors for city badges and zone cards.

## 1.1 Arabic (`ar`) Localization Audit & Limitations (2026-12-02 Closure Review)
- **Official Zone Names**: `name_ar` / `nameAr` currently retains the Persian proper names (`پرتو`, `شعله`, `تابان`, `خورشیدی`) as an explicit fallback because no approved Arabic zone equivalents exist in the product.
- **Public Calculator UI**: `calculator/page.tsx` properly sets `dir={isRTL ? 'rtl' : 'ltr'}` and renders `getLocalizedZoneName(selectedCityData, locale)` and `t('calculator.no_official_zone')` (`بدون منطقة رسمية` in `ar.json`).
- **Admin Zones UI Limitation**: `abr-energy-frontend/src/app/[locale]/admin/zones/page.tsx` is hardcoded in Persian (does not use `useLocale()`, `t()`, or `getLocalizedZoneName()`).
- **City/Province Names**: `Province` and `City` models do not have `name_ar` fields; city/province names in `ar` fall back to Persian `name`.

## 2. TypeScript & Unit Test Verification
- `npx tsc --noEmit`: exited with code `0`.
- `npx vitest run src/__tests__/calculator/ src/app/[locale]/admin/zones/zones-crud.test.tsx`: **8 test files, 44 tests passed**.
