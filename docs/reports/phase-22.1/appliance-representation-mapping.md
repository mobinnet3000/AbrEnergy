# Phase 22.1 — Appliance Representation Mapping

**Module:** `abr-energy-frontend/src/components/calculator/isometric/applianceRepresentation.ts`

## Resolution Priority Pipeline

`resolveApplianceRepresentation(input)` resolves `{ iconKey, zone, representationId, resolutionSource, isFallback }` in strict priority order:

1. **Catalog `icon` Identifier (`catalog-icon`):**
   - Maps stable backend `Appliance.icon` values (`lighting`, `refrigerator`, `tv`, `ac`, `cooler`, `fan`, `computer`, `kettle`, `microwave`, `washing_machine`, `pump`) directly to their isometric representation and building zone.
2. **Category Slug (`category-slug`):**
   - Maps stable `ApplianceCategory.slug` (`lighting`, `refrigeration`, `display-audio`, `computers-it`, `pumps-machinery`, `cooling-heating`, `kitchen-home`), with disambiguation for multi-appliance categories (`cooling-heating` → `ac`/`cooler`/`fan`; `kitchen-home` → `kettle`/`microwave`/`washing_machine`).
3. **Variant Model / Name Hint (`variant-hint`):**
   - Uses `variant.model_identifier` / `variant.name` when top-level identifiers are absent.
4. **Multilingual Keyword Fallback (`keyword-fallback`, `isFallback: true`):**
   - Used ONLY when stable IDs/slugs are missing (e.g., custom user appliances or legacy snapshots without `appliance_id`). Supports Persian (`fa`), English (`en`), and Arabic (`ar`) keywords.
5. **Default Generic Fallback (`default-fallback`, `isFallback: true`):**
   - Falls back to `iconKey: 'generic'` in `preferredZone || 'living'`.
