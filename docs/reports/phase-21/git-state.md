# Phase 21 — Git State Report

- **Branch:** `master` (ahead of `origin/master` by 2 commits: `098c0f7 phase 19.7`, `9aa6d46 calculator phase 14`)
- **Safety Compliance:** No `git reset`, `git clean`, destructive checkout, stash, commit, or push was executed. All pre-existing modified/untracked files and media were preserved.
- **Full Raw Status:** [git-state.log](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-21/evidence/git-state.log)

## Modified Tracked Files (Pre-existing Phases 19.8–20.9 + Phase 21 Fix)
- `AbrEnergy/apps/calculator/api/v1/serializers/catalog.py`
- `AbrEnergy/apps/calculator/api/v1/views/catalog.py`
- `AbrEnergy/apps/calculator/api/v1/views/energy_card.py`
- `AbrEnergy/apps/calculator/card_image.py` *(also updated in Phase 21 for EN mixed-script shaping)*
- `AbrEnergy/apps/calculator/city_import_service.py`
- `AbrEnergy/apps/calculator/management/commands/import_iran_cities.py`
- `AbrEnergy/apps/calculator/management/commands/seed_calculator_foundation.py`
- `AbrEnergy/apps/calculator/pdf_service.py`
- `AbrEnergy/apps/calculator/tests/test_phase18_energy_card_gamification.py` *(Phase 21 regression test added)*
- `AbrEnergy/docker/Dockerfile.dev`
- `AbrEnergy/requirements/base.txt`
- `AbrEnergy/requirements/production.txt`
- `abr-energy-frontend/locales/ar.json`
- `abr-energy-frontend/locales/en.json`
- `abr-energy-frontend/locales/fa.json`
- `abr-energy-frontend/src/api/calculator.ts`
- `abr-energy-frontend/src/app/[locale]/(public)/calculator/page.tsx`
- `abr-energy-frontend/src/app/[locale]/admin/appliances/page.tsx`
- `abr-energy-frontend/src/app/[locale]/admin/zones/page.tsx`
- `abr-energy-frontend/src/app/[locale]/admin/zones/zones-crud.test.tsx`
- `abr-energy-frontend/src/app/[locale]/dashboard/page.tsx`
- `abr-energy-frontend/src/lib/admin-permissions.test.ts`
- `abr-energy-frontend/test-results/.last-run.json` *(updated by Playwright run)*
- `docs/reports/phase-19.4/evidence/01-fa-calculator-desktop.png` *(updated when running legacy `phase-19-4-calculator-e2e.spec.ts`)*

## Untracked Directories / Files
- `AbrEnergy/apps/calculator/fonts/`
- `AbrEnergy/apps/calculator/management/commands/sync_iran_city_zones.py`
- `AbrEnergy/apps/calculator/psh_zones.py`
- `AbrEnergy/apps/calculator/tests/test_phase19_9_pdf_fonts.py`
- `AbrEnergy/apps/calculator/tests/test_phase20_4_catalog_admin.py`
- `AbrEnergy/apps/calculator/tests/test_phase20_psh_zones_and_cities.py`
- `AbrEnergy/media/documents/*`, `AbrEnergy/media/products/*` (pre-existing media preserved)
- `docs/reports/phase-19.8/` through `docs/reports/phase-20.9/`, `docs/reports/reports.zip`
- `docs/reports/phase-21/` *(created in Phase 21)*
- `docs/user-guides/technical/i18n-fallback-policy.md`
