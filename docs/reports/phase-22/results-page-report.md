# Phase 22 — Independent Results Page Report

- **Route:** `/[locale]/calculator/results/[id]` (`abr-energy-frontend/src/app/[locale]/(public)/calculator/results/[id]/page.tsx`)
- **Backend Source:** `GET /api/v1/calculator/history/<uuid:pk>/` enforcing user or `AnonymousSession` ownership (`404` on unauthorized or nonexistent IDs).
- **Refresh Persistence:** Reloading the page (`F5`) re-fetches the persisted `CalculationHistory` record from the backend.
- **Primary KPIs Displayed:**
  - Recommended System Capacity (`kW`)
  - Required Solar Panels (`count` — without "rounded up" / "رو به بالا گرد شده" or `AE-620M`)
  - Required Battery Capacity (`Ah` / `kWh`)
  - Daily Consumption (`kWh`)
- **Verified Actions:**
  1. **Download Technical Report (PDF):** `POST /api/v1/calculator/pdf/` with `{ history_id, lang }`
  2. **Preview Technical Report:** In-app modal summarizing the calculation before PDF download
  3. **Preview Energy Card:** `POST /api/v1/calculator/cards/` opening `EnergyCardModal`
  4. **Share Energy Card:** `EnergyCardModal` Share Token flow
  5. **Request Consultation:** Modal wired to `POST /api/v1/project-inquiry/` (`201 Created` verified in Playwright)
  6. **Edit Inputs:** Navigates to `/[locale]/calculator?edit=[id]` and restores inputs without displaying stale results
  7. **Recalculate:** Navigates to `/[locale]/calculator`
