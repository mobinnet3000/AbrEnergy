# وضعیت Git و فایل‌های تغییرکرده (Batch 01 Final Sign-off)

**تاریخ:** 2026-12-02  
**Branch:** `master` (HEAD: `098c0f7 phase 19.7`)  
**Commit / Push:** هیچ Commit یا Push انجام نشده است. هیچ دستور Git مخرب اجرا نشده است.

## ۱. فایل‌های Tracked تغییریافته (`17` فایل)
- `AbrEnergy/apps/calculator/api/v1/serializers/catalog.py`
- `AbrEnergy/apps/calculator/api/v1/views/catalog.py`
- `AbrEnergy/apps/calculator/card_image.py`
- `AbrEnergy/apps/calculator/city_import_service.py`
- `AbrEnergy/apps/calculator/management/commands/import_iran_cities.py`
- `AbrEnergy/apps/calculator/management/commands/seed_calculator_foundation.py`
- `AbrEnergy/apps/calculator/pdf_service.py`
- `AbrEnergy/docker/Dockerfile.dev` (افزودن `libmagic1` در کنار `fonts-dejavu-core`)
- `AbrEnergy/requirements/base.txt`
- `AbrEnergy/requirements/production.txt`
- `abr-energy-frontend/locales/ar.json`
- `abr-energy-frontend/locales/en.json`
- `abr-energy-frontend/locales/fa.json`
- `abr-energy-frontend/src/api/calculator.ts`
- `abr-energy-frontend/src/app/[locale]/(public)/calculator/page.tsx`
- `abr-energy-frontend/src/app/[locale]/admin/zones/page.tsx`
- `abr-energy-frontend/src/app/[locale]/admin/zones/zones-crud.test.tsx` (به‌روزرسانی تست `ar` برای نام‌های لاتین زون و Fallback فارسی شهرها)

## ۲. فایل‌های Untracked مرتبط با Batch 01
- `AbrEnergy/apps/calculator/fonts/`
- `AbrEnergy/apps/calculator/management/commands/sync_iran_city_zones.py`
- `AbrEnergy/apps/calculator/psh_zones.py` (به‌روزرسانی `name_ar` به `Ray`, `Flare`, `Taban`, `Khorshidi`)
- `AbrEnergy/apps/calculator/tests/test_phase19_9_pdf_fonts.py`
- `AbrEnergy/apps/calculator/tests/test_phase20_psh_zones_and_cities.py` (افزودن Assert برای `name_ar` و `zone_name_ar`)
- `abr-energy-frontend/src/lib/psh-zones.ts` (به‌روزرسانی `nameAr` به `Ray`, `Flare`, `Taban`, `Khorshidi`)
- `abr-energy-frontend/src/__tests__/calculator/phase-20-psh-zones-and-cities.test.tsx` (به‌روزرسانی Assert عربی به `Taban`)
- `docs/user-guides/technical/i18n-fallback-policy.md` (ثبت سیاست رسمی Fallback عربی)
- `docs/reports/phase-20-batch-01/` (گزارش‌ها و فایل‌های Evidence)
