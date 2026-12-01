# Phase 19.5 — E2E Regression Report (Scope B)

## 1. Isolated Execution Environment
To strictly avoid touching any live or production database:
- **Backend:** `python manage.py runserver 127.0.0.1:8001 --noreload` with `DJANGO_SETTINGS_MODULE=config.settings.test` connected exclusively to PostgreSQL test database `abrenv_test`.
- **Database Seeding:** Applied migrations and `seed_calculator_foundation` on `abrenv_test`, plus ensured test accounts (`e2e_admin194@abarenergy.test`, `e2e_customer194@abarenergy.test`) and >20 paginated records (`28` zones, `33` appliances, `26` panels, `25` cities).
- **Frontend:** `npx next dev -p 3001` with `NEXT_PUBLIC_API_URL=http://localhost:8001/api/v1` and `PLAYWRIGHT_BASE_URL=http://localhost:3001` (matching `CORS_ALLOWED_ORIGINS` and `CSRF_TRUSTED_ORIGINS` in `AbrEnergy/config/settings/base.py`).
- **Cleanup:** Both temporary isolated servers were terminated cleanly after E2E completion.

*(Note: An initial attempt using `http://127.0.0.1:3001` timed out because `CORS_ALLOWED_ORIGINS` / `CSRF_TRUSTED_ORIGINS` in `base.py` allow `http://localhost:3001` rather than `127.0.0.1:3001`. Switching `PLAYWRIGHT_BASE_URL` to `http://localhost:3001` resolved the origin mismatch without modifying any project configuration.)*

## 2. Suite Results

### A. `e2e/phase-19-4-calculator-e2e.spec.ts` (`--project=desktop`)
- **Command:** `npx playwright test e2e/phase-19-4-calculator-e2e.spec.ts --project=desktop`
- **Result:** **5 passed (1.1m), Exit Code `0`**
- **Verified Cases:**
  1. `01`: `/fa/calculator` Desktop (1440px) & Mobile (390px) — RTL layout, zero horizontal overflow, isometric rooftop PV panel count matching backend `panel_count`, AC breeze waves toggle on/off, keyboard `Enter` on SVG appliance, empty state reachability, no `P = P =` / `B = B =` duplication, live PDF download.
  2. `02`: `/en/calculator` (LTR) & `/ar/calculator` (RTL) — zero hardcoded Persian leakage, working server-authoritative calculation and PDF download.
  3. `03`: Energy Card Modal & Public Share Link — compact KPI layout, optional phone label without `*`, regenerate & revoke public link flow.
  4. `04`: Customer Calculation History (`/en/dashboard/calculations`) — persisted PV/Panel/PSH/Appliance snapshot rendering, no `$0.00` or `0 yrs` placeholders.
  5. `05`: Admin Pagination & Multilingual Achievements (`/admin/zones`, `/admin/appliances`, `/admin/panels`, `/admin/achievements`) — server-driven pagination across pages and localized achievement view.

### B. `e2e/phase-17-interactive-builder.spec.ts` (`--project=desktop`)
- **Command:** `npx playwright test e2e/phase-17-interactive-builder.spec.ts --project=desktop`
- **Result:** **4 passed (20.0s), Exit Code `0`**
- **Verified Cases:**
  1. Desktop (`1440px`): Interactive appliance selection/removal, active/inactive filtering, backend sync, isometric schematic, and PDF export.
  2. Responsive (`768px`): Zero horizontal overflow and intact isometric schematic.
  3. Responsive (`390px`): Zero horizontal overflow and intact isometric schematic.
  4. Responsive (`360px`): Zero horizontal overflow and intact isometric schematic.
