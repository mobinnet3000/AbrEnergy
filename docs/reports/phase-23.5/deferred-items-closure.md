# Phase 23.5 — Deferred Items Closure & `/admin/seo` Audit

**Date:** 2026-12-08  
**Scope:** Review all deferred items from Phase 23.1–23.4, verify `/admin/seo` in `fa`/`ar`/`en`, and resolve confirmed defects within approved scope without inventing translations or permissions.

---

## 1. Phase 23.1–23.4 Deferred Items Inventory & Final State

| Item ID / Source | Area | Previous State | Phase 23.5 Verification & Action | Final State |
|---|---|---|---|---|
| **ISS-231-06** (`phase-23.1/issue-register.md`, `phase-23.2/dashboard-remediation.md`) | `/admin/seo` (`src/app/[locale]/admin/seo/page.tsx`) | Deferred: hardcoded Persian UI copy; `seo-dashboard.test.tsx` asserts Persian strings | Inspected code & verified live in `fa`/`ar`/`en` against `127.0.0.1:8000`. Shell RTL/LTR, navigation gating, and backend RBAC (`IsSeoAccess`) all work. Inner copy remains Persian-only because no owner-approved `ar`/`en` copy exists (per rule: *"Do not invent missing translations or permissions"*). | **PASS WITH LIMITATIONS** (RBAC/API/RTL shell verified; inner copy Persian-only) |
| **ISS-231-03** (`phase-23.2/dashboard-remediation.md`) | `StatusDonutChart.tsx:34` (`Intl.NumberFormat('en-US')`) | Deferred: Latin digits preserved because `dashboard-hub.test.tsx` asserts `'37'`, `'13'`, etc. | Confirmed `dashboard-hub.test.tsx` (25/25) passes with `en-US` formatting. Preserved intentionally. | **PASS WITH LIMITATIONS** (Intentional for test/design contract) |
| **Phase 23.4 Docker/Linux** (`bleach` in `production.txt`) | `AbrEnergy/requirements/production.txt` | Open finding: `bleach>=6.0,<7.0` present in `base.txt` and imported by `apps/core/sanitizer.py`, missing from `production.txt` | **Resolved:** Added `bleach>=6.0,<7.0` to `AbrEnergy/requirements/production.txt` (matching `base.txt`). | **FIXED IN CODE** (Linux container build still `NOT VERIFIED`) |
| **Phase 23.4 Live E2E + CORS** | Live Frontend (`:3000`) + Backend (`:8000`) | `PASS WITH LIMITATIONS`: Phase 23.2 E2E ran on port `3012` without live CORS alignment | **Resolved & Executed:** Ran live Playwright E2E on `localhost:3000` -> `127.0.0.1:8000`. Caught & fixed SVG `<line x1={isoPt(...)}>` defect in `IsometricApplianceSvgs.tsx:290-291`. | **PASS** (Local dev live E2E; Production domain CORS still `NOT VERIFIED`) |
| **Phase 23.4 Infrastructure** | Docker/Linux build, Linux PDF, Prod `.env`, Prod DB migrate, Backup/Restore | `NOT VERIFIED (Release Blocker)` | Confirmed `docker` and `wsl` distros are unavailable on this Windows host. | **NOT VERIFIED (Release Blocker)** |

---

## 2. Detailed `/admin/seo` Audit (`fa` / `ar` / `en`)

1. **Page Access & Navigation Behavior:**
   - `abr-energy-frontend/src/config/navigation.ts:141`: `/admin/seo` is gated to `['super_admin', 'website_admin', 'seo_manager', 'content_manager', 'analyst']`.
   - `abr-energy-frontend/src/app/[locale]/admin/layout.tsx:71-78`: Unauthenticated users redirect to `/login`; non-staff (`customer`) redirect to `/dashboard`.
   - Live Playwright check (`ADMIN_SEO_RBAC_OK`): `e2e_customer@abarenergy.test` was redirected away from `/fa/admin/seo` and received `403 Forbidden` from `GET /api/v1/admin/seo/overview/`.
2. **Backend API Authorization (`AbrEnergy/apps/core/api/v1/views/seo.py:17-40`):**
   - `IsSeoAccess`:
     - Safe methods (`GET`, `HEAD`, `OPTIONS`): `super_admin`, `website_admin`, `content_manager`, `seo_manager`, `analyst`.
     - Write methods (`POST`, `PATCH`, `PUT`, `DELETE`): `super_admin`, `website_admin`, `content_manager`, `seo_manager`.
   - Verified in `pytest` (`apps/core/tests/test_phase12_29_seo_security.py`, 5 tests passed) and live API (`200 OK` for `super_admin`, `403` for `customer`).
3. **Translations & RTL/LTR:**
   - Live Playwright check (`ADMIN_SEO_FA_AR_EN_OK`): `/fa/admin/seo` (`dir="rtl"`), `/ar/admin/seo` (`dir="rtl"`), and `/en/admin/seo` (`dir="ltr"`) all returned HTTP `200` and loaded `/api/v1/admin/seo/overview/` (`200 OK`).
   - Limitation: `admin/seo/page.tsx` uses hardcoded Persian labels/toasts (matching `seo-dashboard.test.tsx`). No `ar`/`en` keys exist in `locales/*.json` and none were invented.

---

## 3. Updated Phase 23 Audit Matrix (Final State)

| Audit Area | Phase 23.4 Status | Phase 23.5 Final Status | Evidence |
|---|---|---|---|
| Public Pages & Navigation | PASS | **PASS** | `phase-23-2-portfolio-and-cleanup.spec.ts` + live `1440/768/390` `fa/ar/en` check |
| Calculator, Results, Edit & Isometric SVG | PASS WITH LIMITATIONS | **PASS** | Fixed `IsometricApplianceSvgs.tsx:290-291`; `phase-19-4-calculator-e2e.spec.ts` (3/3), `phase-22-1-isometric-edit.spec.ts` (2/2) |
| Energy Card & Public Share Privacy | PASS (Unit/Older E2E) | **PASS** | Live Playwright verification (`ENERGY_CARD_AND_PRIVACY_OK`) |
| Admin Dashboard, Analytics & RBAC | PASS | **PASS** | `phase-19-analytics.spec.ts` (1/1) + `pytest` RBAC suites |
| `/admin/seo` | Deferred | **PASS WITH LIMITATIONS** | RBAC, API, and shell RTL/LTR verified (`ADMIN_SEO_FA_AR_EN_OK`, `ADMIN_SEO_RBAC_OK`); inner copy Persian-only |
| Hidden Portfolio Easter Egg | PASS | **PASS** | `phase-23-2-portfolio-and-cleanup.spec.ts` (4/4) + code inspection |
| Backend `pytest` & Django Checks | PASS | **PASS** | `manage.py check` (0), `makemigrations --check` (0), `pytest -q` (660 passed) |
| Frontend `tsc`, `lint`, `vitest`, `build` | PASS | **PASS** | Re-run after final edit: `tsc` (0), `lint` (0 errors, 54 warnings), `vitest` (126 files / 883 passed), `build` (0) |
| Docker / Linux & Linux PDF Rendering | NOT VERIFIED | **NOT VERIFIED** | `docker` / Linux unavailable on host (`bleach` fixed in `production.txt`) |
| Production Env / Ops / Prod Migrate | NOT VERIFIED | **NOT VERIFIED** | No Production/Staging access |
