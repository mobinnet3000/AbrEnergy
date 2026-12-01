# Phase 19.4 — Changed & Added Files Inventory

*(All pre-existing repository modifications prior to Phase 19.4 were preserved intact.)*

## Modified Backend Files
- `AbrEnergy/apps/calculator/api/v1/views/catalog.py` — Deterministic `"id"` tie-breaker ordering on paginated admin list views.
- `AbrEnergy/apps/calculator/api/v1/serializers/calculator.py` — Extended `CalculationHistoryListSerializer` with saved PV, battery, PSH, appliance snapshot, PDF, and Energy Card summary fields.
- `AbrEnergy/apps/calculator/api/v1/views/calculator.py` — Prefetched `energy_cards` on customer & admin history views; passed `lang` to `generate_calculation_pdf`.
- `AbrEnergy/apps/calculator/pdf_service.py` — Removed `"Phase 16"` subtitle, standardized 2-decimal `bat_ah`, implemented cross-platform font lookup (`get_pdf_font_status`), localized PDF output (`fa`/`en`/`ar`).
- `AbrEnergy/apps/calculator/card_image.py` — Unified portable font path lookup (`_find_font`).
- `AbrEnergy/docker/Dockerfile` — Added `fonts-dejavu-core` package for portable Linux container font support.

## Modified Frontend Files
- `abr-energy-frontend/locales/fa.json` — Added complete Phase 19.4 keys (`calculator`, `dashboard`, `energy_card`, `gamification`, `admin`).
- `abr-energy-frontend/locales/en.json` — Full parity English translations.
- `abr-energy-frontend/locales/ar.json` — Full parity Arabic translations.
- `abr-energy-frontend/src/types/index.ts` — Extended `CalculationHistory` interface with real persisted snapshot fields.
- `abr-energy-frontend/src/app/[locale]/admin/zones/page.tsx` — Server-driven pagination, debounced search, province/zone filtering, retry/error states.
- `abr-energy-frontend/src/app/[locale]/admin/appliances/page.tsx` — Server-driven pagination, debounced search, live variant parent tracking.
- `abr-energy-frontend/src/app/[locale]/admin/panels/page.tsx` — Server-driven pagination, debounced search, status/default filters.
- `abr-energy-frontend/src/app/[locale]/admin/achievements/page.tsx` — Localized table headers, labels, statuses, and code-driven rule policy notice.
- `abr-energy-frontend/src/app/[locale]/dashboard/calculations/page.tsx` — Real snapshot columns, server pagination, detail modal with appliance snapshot, unavailable financial notice, PDF download, and Energy Card modal actions.
- `abr-energy-frontend/src/app/[locale]/dashboard/page.tsx` — Removed misleading `0 yrs` average ROI fallback in favor of positive ROI or `avg_pv_capacity` / `'—'`.
- `abr-energy-frontend/src/app/[locale]/(public)/calculator/page.tsx` — Complete i18n, dynamic backend default panel (no duplicate `AE-620M`), `P =`/`B =` fix, reachable empty state, quick-add `aria-label`s, custom PSH indicator, `lang` passed on PDF download, catalog retry banner.
- `abr-energy-frontend/src/components/calculator/isometric/IsometricBuilding.tsx` — Dynamic rooftop panel polygons, repositioned room labels, localized labels, responsive header pills.
- `abr-energy-frontend/src/components/calculator/isometric/IsometricApplianceSvgs.tsx` — Inactive AC breeze / steam / pulse shutdown, keyboard `Enter`/`Space`, localized `aria-label`.
- `abr-energy-frontend/src/components/calculator/ApplianceCatalogGrid.tsx` — Shared localized catalog/variant naming without Persian leakage.
- `abr-energy-frontend/src/components/calculator/SelectedAppliancesList.tsx` — Clear all / reset defaults controls, localization, `step="0.1"`.
- `abr-energy-frontend/src/components/calculator/LiveEnergySummary.tsx` — Full localization.
- `abr-energy-frontend/src/components/calculator/CustomApplianceDialog.tsx` — Full localization & dynamic `dir`.
- `abr-energy-frontend/src/components/calculator/EnergyCardVisual.tsx` — Compact KPI spacing and removed `truncate` subtitle clipping.
- `abr-energy-frontend/src/components/calculator/EnergyCardModal.tsx` — Removed `*` from optional phone label and handled active hidden public share token state cleanly.
- `abr-energy-frontend/src/components/calculator/GamificationPanel.tsx` — Added first-use hint and progress counters for locked achievements.
- `abr-energy-frontend/src/components/ui/select.tsx` — Set `modal={false}` default on `SelectPrimitive.Root` to prevent transient portal `data-base-ui-inert` interaction blocking.
- `abr-energy-frontend/src/app/globals.css` — Added `scroll-margin-top: 6rem` to interactive controls so fixed header does not cover focused/scrolled elements.

## Modified Existing Test Files
- `abr-energy-frontend/src/app/[locale]/(public)/calculator/calculator-flow.test.tsx`
- `abr-energy-frontend/src/app/[locale]/(public)/calculator/phase16-recommendations.test.tsx`
- `abr-energy-frontend/src/__tests__/calculator/phase-15-load-builder.test.tsx`
- `abr-energy-frontend/src/__tests__/calculator/phase-17-interactive-builder.test.tsx`

## Newly Created Files
- `abr-energy-frontend/src/components/calculator/catalog-i18n.ts`
- `AbrEnergy/apps/calculator/tests/test_phase19_4_remediation.py`
- `abr-energy-frontend/src/__tests__/calculator/phase-19-4-remediation.test.tsx`
- `abr-energy-frontend/src/app/[locale]/dashboard/calculations/calculations-page.test.tsx`
- `abr-energy-frontend/e2e/phase-19-4-calculator-e2e.spec.ts`
- `docs/reports/phase-19.4/*.md` and `docs/reports/phase-19.4/evidence/*`
