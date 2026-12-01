# Phase 19.5 — Catalog Arabic Localization Review (Scope E)

## 1. Current Database & API Schema
Inspected `AbrEnergy/apps/calculator/models.py`, `AbrEnergy/apps/calculator/api/v1/serializers/catalog.py`, and `AbrEnergy/apps/calculator/admin.py`:

| Model | Current Name Fields | Arabic (`name_ar`) Field? |
| --- | --- | --- |
| `ApplianceCategory` | `name` (Persian), `name_en` (English) | No |
| `Appliance` | `name` (Persian), `name_en` (English) | No |
| `ApplianceVariant` | `name` (Persian), `name_en` (English), `model_identifier` | No |
| `SolarPanel` | `name` (Persian), `model_name`, `brand` | No (also no `name_en`) |
| `Province` / `City` | `name` (Persian), `name_en` (English) | No |

## 2. Current Frontend Arabic Behavior
Inspected `abr-energy-frontend/src/components/calculator/catalog-i18n.ts`:
- `getLocalizedCategoryLabel()` maps the 8 seeded categories by `slug` (`AR_CATEGORY_BY_SLUG`), falling back to `name_en` if unmapped.
- `getLocalizedApplianceName()` maps the 9 seeded appliances by Persian `name` (`AR_APPLIANCE_BY_FA`), falling back to `name_en` or `name`.
- `getLocalizedVariantLabel()` returns `name_en`, `model_identifier`, or `${power_w}W` for `en`/`ar` (avoiding Persian leakage for seeded variants).
- **Gap:** Any newly created or custom admin `Appliance`, `ApplianceCategory`, `ApplianceVariant`, or `SolarPanel` without a hardcoded entry in `catalog-i18n.ts` cannot store or display a true Arabic name on `/ar/calculator` and instead falls back to `name_en` / `model_identifier` / Persian `name`.

## 3. Compatibility & Technical Design for `name_ar`
Adding `name_ar` is **architecturally compatible and non-breaking** with the current Django + DRF + Next.js stack:
1. **Models (`apps/calculator/models.py`):** Add optional `name_ar = models.CharField(max_length=..., blank=True, default="", verbose_name="Arabic Name")` to `ApplianceCategory`, `Appliance`, `ApplianceVariant`, and `SolarPanel` (and optionally `name_en` to `SolarPanel`).
2. **Migration:** Additive, nullable/default-empty `AddField` migration; preserves 100% of existing rows with zero data loss.
3. **Serializers & Admin:** Expose `name_ar` in `ApplianceCategorySerializer`, `ApplianceSerializer`, `ApplianceVariantSerializer`, `SolarPanelSerializer`, Django Admin, and `/admin/appliances` & `/admin/panels` forms.
4. **Frontend (`catalog-i18n.ts`):** Prefer `item.name_ar` when `locale === 'ar'`, falling back to `AR_CATEGORY_BY_SLUG` / `AR_APPLIANCE_BY_FA` / `name_en`.

## 4. Phase 19.5 Status
- **Status:** **BLOCKED / REMAINING APPROVED WORK**
- Per Phase 19.5 rules, no speculative Arabic translations or unapproved schema migrations were applied.
- **Required Before Implementation:** Owner approval of the `name_ar` schema migration and supply/verification of official Arabic names for catalog records and solar panels.
