# Phase 19.3 — Prioritized Completion Roadmap

> **Scope Discipline:** This roadmap prioritizes completing the core **Solar Calculator** user experience, admin data management, and verified engineering workflow. Out-of-scope items (Odoo integration, Premium features, Lead Generation, new analytics features, Phase 19 security reopening, unapproved environmental factors, and unapproved engineering formulas) are explicitly excluded.

---

## Required Client / Engineering Decisions (Prerequisites)

Before or alongside the roadmap phases below, the project owner must confirm:

| Decision ID | Topic | Blocks Phase |
| :---: | :--- | :---: |
| **D-01** | **Solar Zone Definition & City-to-Zone Mapping:** Resolve `zone_1` vs `zone_2` both having `psh_value = 6.50`, and approve either PSH range rules (`min_psh..max_psh`) or explicit geographic city-to-zone mapping. | Phase 20.1 / Data Sign-Off |
| **D-02** | **Anonymous Calculation Threshold & Auth Policy:** Decide whether anonymous guests face a calculation limit before registration, whether phone number is required at registration, and whether anonymous history/cards/gamification should merge on login. | Phase 20.4 |
| **D-03** | **Energy Card Share Link Expiration & Data Retention:** Approve token TTL (if any) and `DATA_RETENTION_POLICY` days for unverified phones and anonymous sessions. | Phase 20.4 |
| **D-04** | **SMS / OTP Provider Selection:** Approve provider & credentials if `phone_verified=True` is required for Energy Card sharing or registration. | Phase 20.4 (optional) |
| **D-05** | **Deferred Engineering Formulas (When Ready):** Inverter sizing (`k_d`, motor surge), physical battery cell count, On-Grid/Hybrid rules, and official SATBA/Tavanir CO₂ + Zagros Oak factors. | Future Engineering Phase |

---

## Prioritized Implementation Phases

### Phase 20.1 — Critical Data Integrity, Pagination & Trust Fixes (No Client Blockers)
**Goal:** Fix verified functional bugs where existing backend data is truncated or mislabeled in UI.
- **Tasks:**
  1. **Fix Admin Pagination Truncation (`/admin/zones`, `/admin/appliances`, `/admin/panels`):** Add server-side `page`, `page_size`, `search`, `province`, and `zone` query parameters in `admin/zones/page.tsx`, `admin/appliances/page.tsx`, and `admin/panels/page.tsx` (or dedicated paginated/lookup endpoints) so all 1,123 cities and >20 appliances/panels are reachable.
  2. **Align RBAC Permissions (`product_manager`):** Align `CALCULATOR_MANAGER_ROLES` in `admin-permissions.ts` with backend `IsCalculatorAdmin` (either remove `product_manager` from calculator data management or explicitly grant it in backend if intended by owner).
  3. **Fix Default Panel Dropdown & `panel_rated_power_w` Consistency:** Remove hardcoded `DEFAULT` duplicate in `calculator/page.tsx`, dynamically mark whichever active panel has `is_default=True`, and remove/restrict unvalidated `panel_rated_power_w` fallback in `views/calculator.py`.
  4. **Fix Initial Appliance Hydration & Variant Validation:** Align `INITIAL_SELECTED_APPLIANCES` combo fridge power (`180W` vs `150W`) or derive initial load cleanly from fetched catalog; disallow `power_w = 0` and `default_daily_hours = 0` in `ApplianceVariantSerializer`.
  5. **Add Admin Category UI & Fix Excel Import Path:** Add category management tab/modal in `/admin/appliances` (backend CRUD already exists) and support `.xlsx` file upload in `trigger_excel_import` instead of relying only on hardcoded Windows path `DEFAULT_EXCEL_PATH`.
- **Dependencies:** None (all formulas untouched).
- **Acceptance Criteria:** Admin can search, filter, and bulk-assign any of the 1,123 cities across all 31 provinces; Vitest tests use DRF paginated mock envelopes; changing default panel in `/admin/panels` updates `/calculator` label immediately; 0 RBAC 403 mismatches.

---

### Phase 20.2 — Calculator Workbench UX, Localization & Isometric Completion
**Goal:** Make `/[locale]/calculator` genuinely multilingual (`fa`/`en`/`ar`), resilient, and visually faithful.
- **Tasks:**
  1. **Full i18n Extraction (`fa`/`en`/`ar`):** Move all hardcoded Persian strings in `calculator/page.tsx`, `IsometricBuilding.tsx`, `LiveEnergySummary.tsx`, `ApplianceCatalogGrid.tsx`, `SelectedAppliancesList.tsx`, and `CustomApplianceDialog.tsx` to `locales/{fa,en,ar}.json`; render `name_en` / `labelEn` in English mode.
  2. **Fix Results & Error UX:** Fix `P = P =` / `B = B =` double prefix in 10-point breakdown; add loading/error/retry banner for catalog fetches; surface structured backend validation errors (e.g., `quantity > 1000`); clear `selectedCityData` if user manually overrides `psh` (or show "Custom PSH" indicator).
  3. **Builder Persistence & Controls:** Persist draft load configuration in `sessionStorage` across reloads/navigation; add a "Reset / Clear" control; allow `step="0.1"` or direct decimal input for hours; allow removing down to 0 items so empty states are reachable; add `aria-label` to quick-add `+` button.
  4. **Complete Dynamic Isometric Building:**
     - Bind rooftop solar array rendering in `IsometricBuilding.tsx` to `result?.solar.panel_count` (or fallback preview) with dynamic count badge.
     - Stop AC breeze `animate-pulse` when `isActive=false`.
     - Add quantity visual indicators or consistent badges across all appliance types; fix room label coordinates to avoid overlap; add `whitespace-nowrap` on mobile status badge; add `onKeyDown` (`Enter`/`Space`) for SVG keyboard accessibility.
  5. **Localize `/admin/achievements` Headers & PDF Minor Polish:** Translate English headers in `admin/achievements/page.tsx`; update `pdf_service.py` subtitle (remove `Phase 16`), unify `bat_ah` decimal formatting (`2` decimals), and bundle/verify cross-platform Persian TTF font path for Linux deployment.
- **Dependencies:** Phase 20.1 recommended first (for clean catalog/panel integration).
- **Acceptance Criteria:** `/en/calculator`, `/fa/calculator`, `/ar/calculator` have zero untranslated Persian strings; rooftop PV updates dynamically after calculation; `IsometricBuilding` passes keyboard navigation & zero-overlap checks on 1440px/768px/390px/360px.

---

### Phase 20.3 — Customer Dashboard, Calculation History & Energy Card UX
**Goal:** Align `/dashboard/calculations` and Energy Card modal with the real Phase 16–18 off-grid workflow.
- **Tasks:**
  1. **Fix `/dashboard/calculations` & `CalculationHistoryListSerializer`:** Expose `panel_count`, `irradiation`, `autonomy_days`, `appliances`, and linked `energy_card` summary in `CalculationHistoryListSerializer` (for authenticated owner); remove the misleading `$0.00` USD cost/ROI display when `estimated_cost == 0` and display real solar/battery KPIs + "Download PDF" and "Open/Create Energy Card" actions.
  2. **Energy Card Modal Polish (`EnergyCardModal.tsx`):** Fix compact KPI tile text overflow/truncation (`173.05 Ah`), remove `*` from phone label (clarify phone is required only for public sharing, not PNG download), and clearly explain when an existing card has an active hashed share token (prompting regenerate if link was not saved).
  3. **Gamification Visibility:** Show progress counters on locked achievements (e.g., `2/3` categories explored) and avoid creating un-unlockable custom achievement codes in `/admin/achievements` without warning admins that rules are code-driven.
- **Dependencies:** None (unless client wants anonymous history migration in Phase 20.4).
- **Acceptance Criteria:** Authenticated users see accurate kWh, panel count, panel model, and battery Ah in `/dashboard/calculations` with working PDF & Energy Card actions; zero `$0.00` artifacts for Phase 13–18 off-grid calculations.

---

### Phase 20.4 — Policy-Gated Features (Pending Client Decisions D-01..D-05)
**Goal:** Implement owner-approved product policies and deferred engineering capabilities cleanly.
- **Tasks (Executed ONLY After Explicit Client Sign-Off):**
  1. **D-01:** Apply approved `SolarZone` PSH values and city-to-zone mapping across 1,123 cities.
  2. **D-02:** Implement configurable anonymous calculation-use threshold & registration/merge rules (if requested).
  3. **D-03 / D-04:** Configure `EnergyCardShareToken` TTL, `DATA_RETENTION_POLICY` automation, and SMS/OTP integration (if requested).
  4. **D-05:** Implement inverter sizing, physical battery count, On-Grid/Hybrid formulas, and verified `EnvironmentalFactor` records once approved engineering/scientific inputs are delivered.

---

### Phase 20.5 — Test & E2E Stabilization
**Goal:** Close regression and test coverage gaps identified in `test-coverage-audit.md`.
- **Tasks:**
  1. Fix `e2e/phase-17-interactive-builder.spec.ts` Base UI portal/header scroll interception regression.
  2. Update `e2e/phase-18-energy-card.spec.ts` away from legacy `X-Session-ID` to match Phase 18.4 `HttpOnly` cookie session behavior.
  3. Add Vitest & Playwright coverage for: paginated `/admin/zones` & `/admin/appliances`, `/dashboard/calculations`, `/energy-card/[token]`, province→city cascade, `/en/calculator` & `/ar/calculator` full calculation flows, and dynamic rooftop PV SVG.
- **Dependencies:** Runs alongside/after Phases 20.1–20.3.
- **Acceptance Criteria:** All backend pytest, frontend Vitest, `tsc`, ESLint, `next build`, and Playwright E2E suites pass with Exit Code `0` on isolated test DBs.
