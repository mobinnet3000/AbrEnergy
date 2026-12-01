# Phase 19.7 — Admin Translation Management

## 1. Implemented Admin Interfaces
- **Django Admin (`AbrEnergy/apps/calculator/admin.py`):**
  - Exposed `name_ar` in `ApplianceCategoryAdmin`, `ApplianceAdmin`, `ApplianceVariantAdmin`, `ApplianceVariantInline`, and `SolarPanelAdmin`.
  - Exposed `name_en` in `SolarPanelAdmin`.
- **Next.js Admin — Appliances & Variants (`abr-energy-frontend/src/app/[locale]/admin/appliances/page.tsx`):**
  - Displays Persian (`name`), English (`name_en`), and Arabic (`name_ar`) names on appliance cards and variant rows.
  - Exposes independent `name`, `name_en`, and `name_ar` inputs in both the Appliance create/edit modal and the Variant create/edit form.
  - Sends empty strings (`""`) when `name_en` or `name_ar` are cleared instead of `undefined`, allowing admins to save empty Arabic values without fabricating translations.
- **Next.js Admin — Solar Panels (`abr-energy-frontend/src/app/[locale]/admin/panels/page.tsx`):**
  - Displays `name`, `name_en`, and `name_ar` on panel cards.
  - Exposes independent `name`, `name_en`, and `name_ar` inputs in the panel create/edit modal.
- **Missing-Translation & Fallback Preview (`abr-energy-frontend/src/components/calculator/AdminTranslationStatusBadge.tsx`):**
  - Shows per-locale status badges (`FA`, `EN`, `AR`: `دارد` / `ناموجود`).
  - Inside create/edit forms, displays a live fallback preview showing exactly which value and source locale will be shown to end users when a translation is empty.

## 2. Documented UI Gap (Per Scope Rules)
- **`ApplianceCategory` Next.js Admin Page:** No dedicated Next.js admin CRUD page exists for `ApplianceCategory` in `abr-energy-frontend/src/app/[locale]/admin/`. Categories are managed via Django Admin and `/api/v1/calculator/admin/categories/` (which now both support `name_ar`). Per Phase 19.7 instructions, an unrelated category management subsystem was not built.
- **`product_manager` RBAC Mismatch:** Intentionally untouched per Phase 19.7 rules.
