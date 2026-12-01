# Phase 19.5 — Remaining Blockers & Future Scope

All items below are **BLOCKED** pending explicit project owner / engineering / product approval and were intentionally **not** modified in Phase 19.5:

## 1. Owner-Decision Blockers Identified in Phase 19.5
1. **`product_manager` RBAC Discrepancy (`/admin/appliances`, `/admin/panels`, `/admin/achievements`):**
   - Frontend `CALCULATOR_MANAGER_ROLES` (`abr-energy-frontend/src/lib/admin-permissions.ts`) and `navigation.ts` admit `product_manager`, while backend `IsCalculatorAdmin` (`AbrEnergy/apps/calculator/api/v1/views/catalog.py`, `energy_card.py`) restricts access to `super_admin`, `website_admin`, `engineer` (and read-only `analyst`), causing `403 Forbidden`.
   - Owner must decide whether to restrict frontend or extend backend `IsCalculatorAdmin`.
2. **Licensed Persian/Arabic PDF Font for Linux Production:**
   - `AbrEnergy/docker/Dockerfile` installs `fonts-dejavu-core` (`DejaVuSans.ttf`). No licensed Persian/Arabic font binary (e.g., SIL OFL Vazirmatn or Noto Sans Arabic) is bundled in the repository.
   - Owner approval is required to select and provision an approved open-license font in `AbrEnergy/apps/calculator/fonts/` or via `ABAR_PDF_FONT_PATH`.
3. **Multi-Line RTL PDF Wrapping Defect (`notice_html` in `pdf_service.py`):**
   - Visual inspection of `sample-report-fa.pdf` and `sample-report-ar.pdf` showed that calling `get_display()` on multi-line `<br/>` HTML text before ReportLab line wrapping reverses wrapped line order in the yellow engineering notice box.
4. **Arabic (`name_ar`) Catalog Database Columns & Official Translations:**
   - Models `ApplianceCategory`, `Appliance`, `ApplianceVariant`, `SolarPanel`, `Province`, and `City` lack `name_ar` (and `SolarPanel` lacks `name_en`).
   - Adding `name_ar` migrations and populating real Arabic names for admin-created items requires owner approval and verified Arabic terminology.

## 2. Out-of-Scope / Frozen Engineering & Product Items
Per Phase 19.5 rules, the following remain **Frozen / Future Scope** and were not altered:
- City-to-zone PSH mapping (`zone_1` vs `zone_2` PSH `6.50`) and irradiation coefficients
- Approved solar formula: `P = E / (PSH * 0.76)`
- Approved battery formula: `B = 1.25 * E * D / V` (strictly `48V` Lithium / `12V` Lead-Acid)
- Inverter surge/diversity sizing without motor startup specs
- Physical battery cell/string count without battery model specs
- On-Grid and Hybrid system formulas
- Official CO₂ emission and tree-equivalent factors (environmental metrics remain `UNAVAILABLE`)
- Mandatory registration after `N` calculations (value of `N` undefined)
- SMS/OTP provider integration for Energy Card phone verification
- Public share-link token TTL/expiration policy and PII data retention/deletion policy
- Odoo integration, Lead Generation, Free/Premium tiers, and operational PVsyst integration
- Custom admin achievement rule-builder engine
