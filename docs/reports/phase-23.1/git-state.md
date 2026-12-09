# وضعیت Git قبل از اصلاحات — Phase 23.1

**تاریخ:** 2026-12-07  
**شاخه فعال:** `master` (ahead of `origin/master` by 2 commits)  
**آخرین کامیت‌ها:**
- `098c0f7` phase 19.7
- `9aa6d46` calculator phase 14
- `161bec0` chore(branding): finalize brand favicon icons and remove next placeholders
- `5cc1ec3` feat(phase-12.29): complete platform improvements, UI/UX, brand identity, CMS, security, SEO/GEO & multilingual readiness

## خلاصه تغییرات ثبت‌نشده (Uncommitted Local Changes)
در زمان شروع فاز ۲۳، مخزن شامل تغییرات محلی فازهای ۱۹.۸ تا ۲۲.۴ است که هنوز کامیت نشده‌اند (بدون دستکاری حفظ شدند):

- **Backend (`AbrEnergy/`):**
  - فایل‌های تغییرکرده در `apps/calculator/` (سریالایزرها، ویوها، `card_image.py`, `pdf_service.py`, `environmental.py`, `gamification.py`, `city_import_service.py`, `management/commands/*`)
  - فایل‌های جدید در `apps/calculator/fonts/`, `apps/calculator/psh_zones.py`, `apps/calculator/management/commands/sync_iran_city_zones.py`, و تست‌های فاز ۱۹.۹، ۲۰.۴، ۲۰، ۲۲.۱، ۲۲
  - `AbrEnergy/docker/Dockerfile.dev`, `requirements/base.txt`, `requirements/production.txt`
- **Frontend (`abr-energy-frontend/`):**
  - صفحات و کامپوننت‌های ماشین‌حساب، نمای ایزومتریک (`IsometricPrimitives.tsx`, `IsometricBuilding.tsx`, `IsometricApplianceSvgs.tsx`, `applianceRepresentation.ts`)، نتایج (`/calculator/results/`), ترجمه‌ها (`locales/*.json`)، تست‌های واحد و E2E فازهای ۲۰ تا ۲۲.۴
- **مستندات (`docs/`):**
  - گزارش‌های فازهای `19.8` تا `22.4` و `docs/user-guides/technical/i18n-fallback-policy.md`

## وضعیت تست‌های پایه (Baseline) پیش از هر تغییر
- `python manage.py check` (settings: `config.settings.dev`): **PASS** (0 issues, Exit Code `0`)
- `python -m pytest -q`: **PASS** (660 passed, 1 warning in 42.53s, Exit Code `0`)
- `npx tsc --noEmit`: **PASS** (0 errors, Exit Code `0`)
- `npm run lint`: **PASS** (0 errors, 53 warnings, Exit Code `0`)
- `npm test -- --run`: **PASS** (125 test files, 879 passed, Exit Code `0`)
