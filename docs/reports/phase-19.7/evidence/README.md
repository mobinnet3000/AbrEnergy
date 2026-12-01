# Phase 19.7 — Evidence Summary

## 1. Sample API Responses (`fa`, `en`, `ar`) & Missing-Translation Fallback
Verified via `AbrEnergy/apps/calculator/tests/test_phase19_7_catalog_localization.py`:

### `GET /api/v1/calculator/catalog/categories/`
- `Accept-Language: fa` → `localized_name: "روشنایی"` (`name: "روشنایی"`, `name_en: "Lighting"`, `name_ar: "الإضاءة"`)
- `Accept-Language: en` → `localized_name: "Lighting"`
- `Accept-Language: ar` → `localized_name: "الإضاءة"`
- Missing `name_ar` (`name: "سایر"`, `name_en: "Other"`, `name_ar: ""`) with `Accept-Language: ar` → `localized_name: "Other"`, `name_ar: ""`

### `GET /api/v1/calculator/catalog/appliances/?lang={locale}`
- `lang=fa` → `localized_name: "لامپ روشنایی"`, `localized_category_name: "روشنایی"`, variant `localized_name: "لامپ ال‌ای‌دی ۱۰ وات"`
- `lang=en` → `localized_name: "Lighting Bulb"`, `localized_category_name: "Lighting"`, variant `localized_name: "LED Bulb 10W"`
- `lang=ar` → `localized_name: "مصباح إضاءة"`, `localized_category_name: "الإضاءة"`, variant `localized_name: "مصباح LED 10 واط"`

### `GET /api/v1/calculator/catalog/panels/`
- `AE-620M` (`Accept-Language: ar`) → `localized_name: "لوح شمسي أحادي البلورة 620 واط"`
- `AE-550M` with `name_ar: ""` (`Accept-Language: ar`) → `localized_name: "Monocrystalline 550W Panel"` (fallback to `name_en` without fabricating `name_ar`)

## 2. Migration Verification
- `AbrEnergy/apps/calculator/migrations/0012_phase19_7_catalog_multilingual_names.py`
- `python manage.py makemigrations --check --dry-run` → `No changes detected` (exit code `0`)

## 3. Test & Build Logs Summary
- Backend full suite (`python -m pytest -q`): **596 passed in 15.48s** (exit code `0`)
- Frontend Vitest suite (`npm test -- --run`): **121 test files, 862 tests passed** (exit code `0`)
- Frontend TypeScript (`npx tsc --noEmit`): **passed** (exit code `0`)
- Frontend ESLint (`npm run lint`): **0 errors, 53 warnings** (exit code `0`)
- Frontend Production Build (`npm run build`): **passed** (exit code `0`)
