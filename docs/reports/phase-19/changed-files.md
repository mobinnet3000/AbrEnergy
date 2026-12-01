# Phase 19 — Changed & Created Files

## Backend (`AbrEnergy/`)
- Modified: `AbrEnergy/apps/calculator/models.py` (added DB indexes on `CalculationHistory` and `EnergyCard`)
- Created: `AbrEnergy/apps/calculator/migrations/0011_phase19_analytics_indexes.py`
- Modified: `AbrEnergy/config/settings/base.py` (added `analytics_export` throttle rate)
- Modified: `AbrEnergy/apps/core/throttles.py` (added `AnalyticsExportRateThrottle`)
- Modified: `AbrEnergy/apps/users/api/v1/permissions.py` (added `IsAnalyticsViewer`)
- Created: `AbrEnergy/apps/calculator/analytics_service.py`
- Created: `AbrEnergy/apps/calculator/analytics_excel.py`
- Created: `AbrEnergy/apps/calculator/api/v1/views/analytics.py`
- Created: `AbrEnergy/apps/calculator/api/v1/urls/analytics_urls.py`
- Modified: `AbrEnergy/config/api_v1.py` (mounted `admin/analytics/`)
- Created: `AbrEnergy/apps/calculator/tests/test_phase19_analytics.py`

## Frontend (`abr-energy-frontend/`)
- Modified: `abr-energy-frontend/src/lib/admin-permissions.ts` (`canViewAnalytics`)
- Modified: `abr-energy-frontend/src/config/navigation.ts` (`/admin/analytics` nav item)
- Modified: `abr-energy-frontend/src/app/[locale]/admin/layout.tsx` (`BarChart3` icon mapping)
- Created: `abr-energy-frontend/src/api/analytics.ts`
- Created: `abr-energy-frontend/src/app/[locale]/admin/analytics/page.tsx`
- Created: `abr-energy-frontend/src/app/[locale]/admin/analytics/page.test.tsx`
- Modified: `abr-energy-frontend/locales/fa.json`
- Modified: `abr-energy-frontend/locales/en.json`
- Modified: `abr-energy-frontend/locales/ar.json`
- Created: `abr-energy-frontend/e2e/playwright.phase19.config.ts`
- Created: `abr-energy-frontend/e2e/phase-19-analytics.spec.ts`

## Reports & Evidence (`docs/reports/phase-19/`)
- `final-report-fa.md`, `architecture-and-data-source-audit.md`, `kpi-definitions.md`, `backend-api-report.md`, `frontend-implementation.md`, `excel-export-report.md`, `performance-and-query-audit.md`, `privacy-and-permissions-audit.md`, `test-results.md`, `changed-files.md`, `known-limitations.md`, `evidence/`
