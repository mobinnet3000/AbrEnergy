# Phase 19.4 — Remaining Blockers & Owner-Decision Items

The items below were intentionally **not implemented** in Phase 19.4 because they require explicit client/product approval, licensed asset provisioning, or architectural/schema decisions beyond confirmed bug-fix scope:

1. **`product_manager` RBAC Discrepancy (`/admin/*` calculator endpoints)**:
   - Frontend `CALCULATOR_MANAGER_ROLES` (`abr-energy-frontend/src/lib/admin-permissions.ts`) permits `'product_manager'` to open calculator admin routes, whereas backend `IsCalculatorAdmin` (`AbrEnergy/apps/calculator/api/v1/views/catalog.py`) permits only `['super_admin', 'website_admin', 'engineer']` (plus read-only `'analyst'`), resulting in `403 Forbidden` for `product_manager`.
   - Owner decision required on whether `product_manager` should manage calculator catalogs or be excluded from `CALCULATOR_MANAGER_ROLES`.

2. **Licensed Persian/Arabic Font Asset for Headless Linux PDF Rendering**:
   - No Persian/Arabic TrueType font binary was added to the repository to avoid introducing assets without verified redistribution licensing.
   - Linux production Docker images now install `fonts-dejavu-core` (for baseline Unicode and reliable English PDF output), and `pdf_service.py` supports `ABAR_PDF_FONT_PATH` / `settings.PDF_FONT_PATH`.
   - For high-polish Persian/Arabic PDF typography in Linux production, provision an approved font (e.g., SIL OFL Vazirmatn) in the runtime image or configure `ABAR_PDF_FONT_PATH`.

3. **Arabic (`_ar`) Catalog Database Columns**:
   - Models `Appliance`, `ApplianceCategory`, `ApplianceVariant`, `SolarPanel`, `Province`, and `City` currently define Persian (`name`) and optional English (`name_en`) fields, with no `_ar` fields.
   - Seeded residential categories/appliances and variants render cleanly on `/ar/calculator` via frontend slug/name mapping (`catalog-i18n.ts`), while newly created admin catalog records without Arabic fields display `name_en` or technical model identifiers instead of Persian fallback. Full Arabic catalog editing requires adding `name_ar` migrations if desired.

4. **Approved Business & Engineering Extensions Deferred by Client Scope**:
   - Financial pricing / BOM / installation cost & ROI formulas (currently reported transparently as unavailable).
   - Inverter surge/diversity factor sizing and physical battery cell/string count calculations.
   - Real SMS/OTP verification provider for Energy Card phone collection.
   - Public share-link token TTL/expiration policy and PII data retention schedule.
   - Official grid CO₂ emission factors and Zagros Oak sequestration factors (environmental card section remains `UNAVAILABLE`).
   - Dynamic condition-builder engine for custom admin-created achievements (admin UI now states code-driven rule behavior explicitly).
   - Historical city-to-zone / PSH parity review (`zone_1` vs `zone_2` PSH `6.50` left unchanged per engineering freeze).
