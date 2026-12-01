# Phase 19.3 — Frontend UX/UI Audit

## 1. Inspection Methodology & Visual Evidence Disclosure

- **Source Code Inspected:** `calculator/page.tsx`, `ApplianceCatalogGrid.tsx`, `SelectedAppliancesList.tsx`, `LiveEnergySummary.tsx`, `CustomApplianceDialog.tsx`, `IsometricBuilding.tsx`, `IsometricApplianceSvgs.tsx`, `EnergyCardVisual.tsx`, `EnergyCardModal.tsx`, `GamificationPanel.tsx`, `energy-card/[token]/page.tsx`, `dashboard/page.tsx`, `dashboard/calculations/page.tsx`, `admin/appliances/page.tsx`, `admin/zones/page.tsx`, `admin/panels/page.tsx`, `admin/achievements/page.tsx`, `locales/{fa,en,ar}.json`.
- **Live Browser Disclosure:** Although dev servers were detected listening on ports `3000` and `8000`, live interactive browser inspection was **not executed** to strictly respect Phase 19.3 safety rules (avoiding writes to the active database via `/calculate/` `save_history: true` or touching running processes).
- **Direct Visual Evidence Inspected:** Existing Playwright screenshots from Phases 14–18.3:
  - [01-before-initial-state-desktop.png](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-17/evidence/01-before-initial-state-desktop.png)
  - [02-after-medium-load-calculated-desktop.png](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-17/evidence/02-after-medium-load-calculated-desktop.png)
  - [06-responsive-mobile-390.png](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-17/evidence/06-responsive-mobile-390.png)
  - [07-responsive-mobile-360.png](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-17/evidence/07-responsive-mobile-360.png)
  - [14-multilingual-en-ltr.png](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-15/after/14-multilingual-en-ltr.png)
  - [phase18-3-fa-desktop.png](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-18.3/evidence/phase18-3-fa-desktop.png)
  - [phase18-3-en-desktop.png](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-18.3/evidence/phase18-3-en-desktop.png)
  - [phase18-3-fa-mobile.png](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-18.3/evidence/phase18-3-fa-mobile.png)
  - [admin-appliances-catalog.png](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-14/evidence/admin-appliances-catalog.png)
  - [admin-zones-cities.png](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-14/evidence/admin-zones-cities.png)
  - [10-admin-panels-desktop.png](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-16/evidence/10-admin-panels-desktop.png)

---

## 2. Page & Component Findings

### A. Brand Consistency & Visual Design
- **Strengths (Visual Evidence + Source):** Public `/calculator`, `EnergyCardVisual`, `GamificationPanel`, and `/admin/*` pages align well with AbarEnergy's emerald/slate engineering palette (`card-engineering`, `InternalPageShell`, `InternalPageHeader`). Brand name `AbarEnergy` is consistent across UI and PDF.

### B. Multilingual / RTL & LTR Support (Critical Gap)
- **Verified Visual Defect (`14-multilingual-en-ltr.png` + Source):** On `/en/calculator` and `/ar/calculator`, only `InternalPageHeader`, the top line of the Engineering Notice, and Phase 18 components (`EnergyCardVisual`, `EnergyCardModal`, `GamificationPanel`) use `t(...)`. The entire Phase 15–16 calculator workbench is **hardcoded in Persian**:
  - `IsometricBuilding.tsx`: Header, `حالت روز/شب`, `فعال / نوع`, SVG room & rooftop labels (`labelEn` in `ZONE_ANCHORS` is unused), empty state, inspection tooltip, and `sr-only` table.
  - `LiveEnergySummary.tsx`: Header, 4 KPI labels, category breakdown, top consumers.
  - `ApplianceCatalogGrid.tsx`: Category `"همه دسته‌ها"`, search placeholder, `"افزودن به ساختمان"`, `"در ساختمان"`, and always displays `app.name` / `cat.name` instead of `name_en` when `locale === 'en'`.
  - `SelectedAppliancesList.tsx` & `CustomApplianceDialog.tsx`: All labels, buttons, and toast messages.
  - `calculator/page.tsx`: Formula subtext in notice banner (line 717), 5 scenario buttons, quick-adder, city/panel selectors, 10-point results, engineering boundaries, and validation toasts.
- **`/admin/achievements/page.tsx` (Source):** Uses raw English table headers (`Code`, `Title (FA / EN)`, `Points`, `Order`, `Active`, `Actions`) and `"Active"/"Inactive"` badges even in Persian RTL mode.
- **Public Energy Card (`phase18-3-en-desktop.png`, `phase18-3-fa-mobile.png`):** Clean RTL/LTR rendering, localized badges, and scientific provenance notice.

### C. Isometric Building Visualization (`IsometricBuilding.tsx` & `IsometricApplianceSvgs.tsx`)
- **Static Rooftop PV (`IsometricBuilding.tsx#L320-L367`):** Always draws 3 hardcoded blue polygons regardless of calculated `panel_count` (e.g. 1 panel vs 20 panels).
- **Label Overlaps (`01-before-initial-state-desktop.png`):** SVG text `"آشپزخانه و برودت"` (`x=630, y=220`) touches the top of the refrigerator (`[730, 350]`), and `"تاسیسات، سرمایش و تهویه"` (`x=500, y=515`) collides with the water pump (`[450, 560]`).
- **Inactive State Bug (`IsometricApplianceSvgs.tsx#L257-L272`):** `IsometricAirConditioner` continues animating `animate-pulse` breeze waves when `isActive=false`.
- **Mobile Pill Wrapping (`06-responsive-mobile-390.png`, `07-responsive-mobile-360.png`):** Top status badge `4 فعال / 4 نوع` wraps across 3 lines inside a rounded pill (`IsometricBuilding.tsx#L157-L162`, lacks `whitespace-nowrap`).
- **Keyboard Accessibility:** `<g role="button" tabIndex={0}>` has `onClick` only and lacks `onKeyDown` (`Enter`/`Space`) support.

### D. Calculator Results, Formulas Display & Parameters (`calculator/page.tsx`)
- **Double Prefix Bug (Visual Evidence `02-after-medium-load-calculated-desktop.png` + `calculator/page.tsx#L1317,#L1323`):** Renders `P = P = 7595.00 Wh/day / ...` and `B = B = (1.25 × ...)` because backend `breakdown` already contains `P = ` and `B = `, and bidirectional LTR-in-RTL wrapping splits formulas awkwardly.
- **Duplicate Panel Option & Stale Default Label (`calculator/page.tsx#L1069-L1076`):** Hardcoded `DEFAULT` item (`"پنل پیش‌فرض سیستم (AE-620M — 620W)"`) duplicates `AE-620M` from `panelsList` and does not reflect admin changes to `is_default`.
- **Silent Catalog Errors & No Loading State (`calculator/page.tsx#L296-L324`):** All 4 catalog fetches silently ignore failures (`.catch(() => {})`) with no skeleton or retry banner.
- **Builder Persistence & Controls:** No `sessionStorage`/URL persistence across reload; no "Reset Builder" button; `handleRemoveAppliance` prevents deleting the last item (so empty states are unreachable); slider `step="0.5"` cannot smoothly select `0.1`–`0.3h` appliances; quick-add `+` button (`line 929`) has no `aria-label`.

### E. Energy Card Modal & Public Card (`EnergyCardModal.tsx`, `EnergyCardVisual.tsx`)
- **KPI Overflow/Truncation in Compact Modal (`phase18-3-fa-desktop.png`):** In 4-column compact modal layout, `173.05 Ah` presses against the tile border and subtitles `AE-620M (...` and `لیتیوم (48V...` truncate.
- **Misleading Required Asterisk (`EnergyCardModal.tsx#L227`):** Phone label displays `*` (`شماره موبایل (09xxxxxxxxx) *`) even though PNG download does not require a phone number.
- **Share Link Not Recoverable After Reopen/Reload:** `EnergyCardOwnerSerializer` omits raw token (stored as SHA-256 hash), so closing `EnergyCardModal` hides the share link unless the user clicks Regenerate Token (which invalidates the prior URL).

### F. Customer Dashboard & Admin Calculator Pages
- **Customer Dashboard (`/dashboard/calculations`):** Formats `estimated_cost = 0` in **USD (`$0.00`)** and `roi_years = 0`, while omitting actual Phase 16/18 outputs (`panel_count`, `battery_capacity`, `psh`, `appliances`, PDF export, Energy Card link).
- **Admin Zones (`/admin/zones` — `admin-zones-cities.png`):** Shows `فهرست شهرهای ایران (20)` / `نمایش: 20 شهر` instead of `1,123` due to missing server pagination params against `StandardPagination`. Same truncation risk exists on `/admin/appliances` and `/admin/panels`.

---

## 3. Prioritized UX/UI Improvements

| Priority | Component / Page | Improvement |
| :---: | :--- | :--- |
| **P0** | `/admin/zones`, `/admin/appliances`, `/admin/panels` | Wire server-side pagination & query filters (`page`, `page_size`, `search`, `province`, `zone`) so all 1,123 cities and >20 appliances/panels are accessible. |
| **P0** | `/[locale]/calculator` & `components/calculator/*` | Externalize all hardcoded Persian strings to `locales/{fa,en,ar}.json` and use `name_en` / `labelEn` in English mode. |
| **P1** | `calculator/page.tsx` (Results & Selectors) | Fix `P = P =` / `B = B =` double prefix, isolate `dir="ltr"` blocks cleanly, remove duplicate `DEFAULT` panel option using actual `is_default` panel, and add catalog loading/error retry UI. |
| **P1** | `dashboard/calculations/page.tsx` | Replace `$0.00` USD cost display with real off-grid engineering columns (`panel_count`, `panel_capacity`, `battery_capacity`, `psh`) + PDF/Energy Card actions. |
| **P1** | `IsometricBuilding.tsx` & `IsometricApplianceSvgs.tsx` | Dynamically reflect `result.solar.panel_count` on rooftop, stop AC breeze animation when `isActive=false`, fix mobile `whitespace-nowrap` badge, reposition overlapping room labels, and add keyboard `onKeyDown`. |
| **P2** | `EnergyCardModal.tsx` & `EnergyCardVisual.tsx` | Fix compact KPI tile text sizing/wrapping, remove `*` from phone label (clarify required only for public link), and document/handle token visibility UX. |
| **P2** | `calculator/page.tsx` (Builder QoL) | Persist draft builder state in `sessionStorage`, add Reset button, allow `step="0.1"` or numeric input for hours, add `aria-label` to quick-add button, and allow empty state / clear-all. |
| **P2** | `admin/achievements/page.tsx` | Localize English table headers and badges using `t(...)`. |
