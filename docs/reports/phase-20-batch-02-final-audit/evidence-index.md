# Evidence Index — Batch 02 Final Verification Audit

**Audit Date:** 2026-12-02  
**Mode:** Strict Read-Only Audit

## ۱. دستورات خواندنی اجراشده در این ممیزی
- `git status --short` / `git status --porcelain`
- `git branch --show-current` → `master`
- `git rev-parse HEAD` → `098c0f7f2bc3dafa5191f95eaec5c904436f1b7a`
- `git log -n 5 --oneline` & `git show --stat 098c0f7f2bc3dafa5191f95eaec5c904436f1b7a`
- `Get-Command docker -ErrorAction SilentlyContinue` → بدون خروجی (Docker نصب نیست)
- `python --version` (`Python 3.14.6`), `node --version` (`v24.18.0`), `npm --version` (`12.0.2`)
- اجرای مستقل تست Backend: `Set-Location "AbrEnergy"; python -m pytest -q` → **649 passed, 1 warning in 31.46s** (`Exit Code: 0`)
- اجرای مستقل TypeScript و تست‌های هدفمند Frontend:
  - `npx tsc --noEmit` → **0 errors** (`Exit Code: 0`)
  - `npx vitest run src/app/[locale]/admin/appliances/appliances-crud.test.tsx src/app/[locale]/admin/panels/panels-crud.test.tsx src/lib/admin-permissions.test.ts "src/app/[locale]/(public)/calculator/" "src/__tests__/calculator/" src/components/dashboard/phase-12-41-dashboard.test.tsx src/app/[locale]/admin/analytics/page.test.tsx src/components/calculator/EnergyCardVisual.test.tsx` → **16 test files, 84 passed** (`Exit Code: 0`)

## ۲. فایل‌های کد و پیکربندی بررسی‌شده
- `AbrEnergy/pytest.ini`
- `AbrEnergy/config/settings/test.py`
- `AbrEnergy/apps/calculator/api/v1/views/catalog.py`
- `AbrEnergy/apps/calculator/api/v1/views/energy_card.py`
- `AbrEnergy/apps/calculator/api/v1/urls/__init__.py`
- `AbrEnergy/apps/calculator/api/v1/urls/admin_urls.py`
- `AbrEnergy/apps/calculator/models.py`
- `AbrEnergy/apps/calculator/migrations/0011_phase19_analytics_indexes.py`
- `AbrEnergy/apps/calculator/migrations/0012_phase19_7_catalog_multilingual_names.py`
- `AbrEnergy/apps/users/migrations/0003_user_token_version.py`
- `AbrEnergy/apps/calculator/tests/test_phase20_4_catalog_admin.py`
- `AbrEnergy/apps/calculator/tests/test_phase19_9_pdf_fonts.py`
- `AbrEnergy/apps/calculator/fonts/` (`Vazirmatn-Regular.ttf`, `Vazirmatn-Bold.ttf`, `OFL.txt`)
- `AbrEnergy/requirements/base.txt`, `AbrEnergy/requirements/production.txt`
- `AbrEnergy/docker/Dockerfile`, `AbrEnergy/docker/Dockerfile.dev`
- `abr-energy-frontend/src/lib/admin-permissions.ts`
- `abr-energy-frontend/src/lib/admin-permissions.test.ts`
- `abr-energy-frontend/src/config/navigation.ts`
- `abr-energy-frontend/src/app/[locale]/admin/appliances/page.tsx`
- `abr-energy-frontend/src/app/[locale]/admin/panels/page.tsx`
- `abr-energy-frontend/src/app/[locale]/admin/zones/page.tsx`
- `abr-energy-frontend/src/app/[locale]/admin/achievements/page.tsx`

## ۳. گزارش‌ها و Logهای قبلی بررسی‌شده
- `docs/reports/phase-20-batch-02/` (`final-batch-report-fa.md`, `final-remaining-blockers.md`, `engineering-decisions.md`, `security-review.md`, `final-test-matrix.md`, `git-state.md`, `evidence/*.log`)
- `docs/reports/phase-20.4/` (`final-report-fa.md`, `test-results.md`, `evidence/*.log`)
- `docs/reports/phase-20.5/` (`final-report-fa.md`, `test-results.md`, `evidence/*.log`)
- `docs/reports/phase-20.6/` (`final-report-fa.md`, `test-results.md`, `evidence/*.log`, `evidence/sample-calculation-*.pdf`, `evidence/sample-energy-card-*.png`)
- `docs/reports/phase-20-batch-01/` (`changed-files.md`, `git-state.md`, `migration-safety.md`, `final-remaining-blockers.md`)
