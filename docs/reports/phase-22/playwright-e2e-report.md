# Phase 22 — Playwright E2E Report

## Execution Environment
- **Isolation:** Dedicated temporary PostgreSQL database `abarenergy_e2e_p22` (created, migrated, seeded with `seed_calculator_foundation`, and dropped in `finally:` after test completion; zero changes to dev/staging/prod DB).
- **Backend:** Django `runserver localhost:8022` (`DJANGO_SETTINGS_MODULE=config.settings.test`)
- **Frontend:** Next.js production build (`.next-e2e` with `NEXT_PUBLIC_API_URL=http://localhost:8022/api/v1`, removed after run) on `http://localhost:3022`.

## Command & Result
```
npx playwright test e2e/phase-19-4-calculator-e2e.spec.ts e2e/phase-22-calculator-redesign.spec.ts --project=desktop
```
- **Exit Code:** `0`
- **Total:** `7 passed (55.2s)`

## Scenarios Verified
1. `phase-19-4-calculator-e2e.spec.ts` (01): `/fa/calculator` Isometric SVG, Quick Compare, Reset Defaults, province/city selection, Calculate -> redirect to `/fa/calculator/results/[id]`, real PDF download (`application/pdf`), zero horizontal overflow, zero console/page errors.
2. `phase-19-4-calculator-e2e.spec.ts` (02): `/en/calculator` (LTR, zero Persian characters) & `/ar/calculator` (RTL, zero Persian-specific characters).
3. `phase-19-4-calculator-e2e.spec.ts` (03): Authenticated customer login, `/en/dashboard` `GamificationPanel` visible, `/en/dashboard/calculations` accessible.
4. `phase-22-calculator-redesign.spec.ts` (01): 3-step form, validation blocking empty appliances, custom appliance dialog, mobile `390px` zero overflow.
5. `phase-22-calculator-redesign.spec.ts` (02): Independent Results page, `F5` refresh recovery, Environmental Impact card, Report Preview modal, Energy Card modal, Consultation modal (`POST /api/v1/project-inquiry/` -> `201`), Edit Inputs (`?edit=[id]`).
6. `phase-22-calculator-redesign.spec.ts` (03): Responsive matrix (`1440x900`, `1024x768`, `768x1024`, `390x844`) & `en`/`ar` screenshots.
7. `phase-22-calculator-redesign.spec.ts` (04): `/fa/dashboard` GamificationPanel & account history screenshot.
