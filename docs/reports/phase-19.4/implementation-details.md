# Phase 19.4 — Technical Implementation Details

## Architecture & Change Summary

Phase 19.4 addressed confirmed defects in Scopes A through G strictly within approved engineering and product boundaries.

### Backend (`AbrEnergy/`)
1. **Deterministic Catalog Pagination Ordering (`apps/calculator/api/v1/views/catalog.py`)**:
   - Added `"id"` tie-breaker to `ordering` across `AdminApplianceListCreateView`, `AdminSolarZoneListCreateView`, `AdminCityListCreateView`, and `AdminSolarPanelListCreateView` so `StandardPagination` (`PAGE_SIZE = 20`) never drops or duplicates items across pages.
2. **Calculation History Snapshot Serialization (`apps/calculator/api/v1/serializers/calculator.py`, `apps/calculator/api/v1/views/calculator.py`)**:
   - Enriched `CalculationHistoryListSerializer` with `daily_consumption_wh`, `irradiation`, `battery_type`, `nominal_voltage_v`, `actual_array_capacity_kw`, `actual_array_capacity_w`, `panel_count`, `panel_model_name`, `panel_rated_power_w`, `battery_energy_kwh`, `autonomy_days`, `appliances`, `has_pdf`, and `energy_card` (`{id, is_public, display_name}` or `null`).
   - Updated `CalculationHistoryView.get_queryset()` and `AdminCalculationHistoryView.queryset` to `prefetch_related("energy_cards")` and order deterministically by `("-created_at", "id")`. `IsAuthenticated` permission on customer history remains enforced.
3. **Portable & Localized PDF / Image Generation (`apps/calculator/pdf_service.py`, `apps/calculator/card_image.py`, `apps/calculator/api/v1/views/calculator.py`, `docker/Dockerfile`)**:
   - Removed the obsolete `"AbarEnergy Phase 16"` subtitle.
   - Standardized battery capacity formatting (`bat_ah`) to 2 decimal places (`f"{float(...):.2f}"`).
   - Added `_get_font_candidates()` and `get_pdf_font_status()` checking `ABAR_PDF_FONT_PATH`, `settings.PDF_FONT_PATH`, app/static font dirs, Linux (`/usr/share/fonts/truetype/dejavu/...`), macOS, and Windows system fonts cleanly without hardcoded OS-specific crashes.
   - Added `_PDF_STRINGS` and `_format_text()` localization for `fa`, `en`, and `ar` driven by `lang` in `export_calculation_pdf`.
   - Updated `card_image.py` font resolution and added `fonts-dejavu-core` to `docker/Dockerfile`.

### Frontend (`abr-energy-frontend/`)
1. **Admin Pagination & Search (`src/app/[locale]/admin/{zones,appliances,panels}/page.tsx`)**:
   - Connected URL-free controlled server pagination (`page`, `page_size=20`), debounced `search`, and server filter parameters while resetting `page` to `1` on search/filter change and handling loading/error/retry/empty states cleanly.
2. **Calculator Page & Components (`src/app/[locale]/(public)/calculator/page.tsx`, `src/components/calculator/*`)**:
   - Replaced remaining Persian strings with `useLocale()` keys (`fa`/`en`/`ar`), added localized initial & scenario presets (`getPresetCatalogTexts`, `getInitialSelectedAppliances`), added catalog load error + retry banner, custom PSH override indicator (`isCustomPsh`), and structured API error extraction (`extractApiErrorMessage`).
   - Removed hardcoded `<SelectItem value="DEFAULT">` duplicate and dynamically preselected the backend `is_default` panel.
   - Fixed `P = P =` and `B = B =` double prefixes using explicit prefix checks.
   - Enabled removing appliances down to 0 (`Clear All` + `Reset Defaults`) so empty state is genuinely reachable.
   - Added `aria-label` attributes on quick-add inputs and the quick-add `+` button.
   - Created `src/components/calculator/catalog-i18n.ts` to keep `en`/`ar` catalog and variant rendering free of Persian text fallback when DB `ApplianceVariant` or `SolarPanel` lacks localized titles.
3. **Isometric Visualization (`src/components/calculator/isometric/{IsometricBuilding.tsx,IsometricApplianceSvgs.tsx}`)**:
   - Computed rooftop PV polygon geometry from authoritative `panelCount` (`0`, preview outline, `1..12` rendered panels + exact `panelCount` badge).
   - Conditionally rendered `ac-breeze-waves`, steam, and active pulse animations strictly when `isActive !== false`.
   - Moved room labels (`(220,460)`, `(780,460)`, `(500,622)`) away from appliance anchors and added keyboard `Enter`/`Space` handling with localized `aria-label`s.
4. **Customer Dashboard History (`src/app/[locale]/dashboard/calculations/page.tsx`, `src/app/[locale]/dashboard/page.tsx`, `src/types/index.ts`)**:
   - Replaced fake `$0.00` USD and `0 yrs` ROI placeholders with persisted solar/battery sizing KPIs, server-driven pagination, detail modal with historical `appliances` snapshot, honest financial-unavailable notice, PDF download, and Energy Card create/open integration.
5. **Energy Card, Gamification & Overlay Accessibility (`EnergyCardVisual.tsx`, `EnergyCardModal.tsx`, `GamificationPanel.tsx`, `admin/achievements/page.tsx`, `components/ui/select.tsx`, `app/globals.css`)**:
   - Removed `truncate` and eased padding/typography in compact Energy Card KPIs.
   - Removed misleading `*` from optional phone label in `EnergyCardModal.tsx` and added active-hidden token controls (`Regenerate Token` + `Revoke Public Sharing`).
   - Added first-use hint and progress counters to `GamificationPanel.tsx` and code-driven rule notice + localized table headers in `admin/achievements/page.tsx`.
   - Set `modal={false}` default on `SelectPrimitive.Root` and added `scroll-margin-top: 6rem` to interactive controls in `globals.css`.
