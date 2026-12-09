# Phase 23.5 — Full Critical-Path E2E Regression

**Date:** 2026-12-08  
**Environment:** Windows 11 host; Live Django dev server (`python manage.py runserver 127.0.0.1:8000`, SQLite dev DB with seeded catalog + E2E test users) + Next.js production server (`npx next start -p 3000`, `NEXT_PUBLIC_API_URL` default `http://localhost:8000/api/v1`).

---

## 1. Execution Summary

| Test Suite / Command | Coverage | Exit Code | Result |
|---|---|---:|---|
| `npx playwright test e2e/phase-23-2-portfolio-and-cleanup.spec.ts e2e/phase-22-1-isometric-edit.spec.ts --project=desktop` | Home cleanup, navigation, sitemap/noindex, Hidden Portfolio 10-click Easter Egg (`fa`/`ar`/`en`, `1440px`/`768px`/`390px`), Isometric views, calculation -> result -> edit & state restoration | **0** | **6 passed** (42.4s) |
| `npx playwright test e2e/phase-19-4-calculator-e2e.spec.ts --project=desktop` | `/fa/calculator` isometric SVG, Quick Compare, Reset Defaults, province/city selection, calculation submit, `/fa/calculator/results/[id]`, PDF download (`application/pdf`), `/en` & `/ar` localization, customer dashboard gamification & history | **0** | **3 passed** (12.9s) |
| `$env:E2E_API_ORIGIN="http://localhost:8000"; npx playwright test e2e/phase-19-analytics.spec.ts --project=desktop` | Admin login, `/fa/admin/analytics` KPI accuracy vs live API, all 10 filters, XLSX export & content audit, empty state, mobile `390px` RTL, customer `403` RBAC denial | **0** | **1 passed** (15.3s) |
| `node ".../scratch/verify_live.mjs"` (part 1: responsive & locale) | `1440x900`, `768x1024`, `390x844` across `fa`/`ar`/`en` on `/` and `/calculator` (18 checks: `dir` + zero horizontal overflow) | **0** (part 1 printed `RESPONSIVE_AND_LOCALE_OK`) | **PASS** (18/18 viewports/locales) |
| `node ".../scratch/verify_live.mjs"` (parts 2 & 3) | Energy Card create, PNG download (magic bytes verified), publish, public `/fa/energy-card/[token]` privacy (no phone leak), `/admin/seo` in `fa`/`ar`/`en`, customer `403` on `/admin/seo` | **0** | **PASS** (`ENERGY_CARD_AND_PRIVACY_OK`, `ADMIN_SEO_FA_AR_EN_OK`, `ADMIN_SEO_RBAC_OK`) |

---

## 2. Issues Diagnosed & Resolved During Live E2E

1. **SVG Attribute Defect Caught by Live Browser Console Check (`IsometricApplianceSvgs.tsx:290-291`):**
   - **Symptom:** `phase-19-4-calculator-e2e.spec.ts` failed on `expect(consoleErrors).toEqual([])` with `Error: <line> attribute x1: Expected length, "24.1,0.8".`
   - **Root Cause:** Lines 290–291 of `abr-energy-frontend/src/components/calculator/isometric/IsometricApplianceSvgs.tsx` passed `isoPt(...)` (returns `"x,y"` string) to `x1` and `x2` instead of `iso(...)[0]`.
   - **Fix:** Replaced `isoPt(...)` with `iso(...)[0]` on lines 290–291, rebuilt with `npm run build`, and re-ran `phase-19-4-calculator-e2e.spec.ts` (**3 passed, 0 console errors**).

2. **Anonymous Rate-Limit Bucket (`429 Too Many Requests`) in Local Dev:**
   - **Symptom:** After running multiple anonymous E2E suites back-to-back against `127.0.0.1:8000`, Django's `AnonRateThrottle` (`100/hour`) returned `429` (confirming rate limiting is active).
   - **Action:** Restarted the local dev server to clear `LocMemCache` without weakening any throttle settings.

3. **Legacy Phase 18.1 Spec Drift (`e2e/phase-18-energy-card.spec.ts`):**
   - **Observation:** Running `phase-18-energy-card.spec.ts` exited `1` because it expects `data-testid="gamification-panel"` on `/fa/calculator`, whereas Phase 19.4/22 moved results/gamification to `/results/[id]` and `/dashboard`.
   - **Verification:** Verified the full live Energy Card creation, PNG download, publish, and public share privacy flow via `verify_live.mjs` (`ENERGY_CARD_AND_PRIVACY_OK`).
