# Phase 19.7 — Catalog Localization Audit

## 1. Scope & Supported Locales
- Persian (`fa`) — primary/default locale
- English (`en`)
- Arabic (`ar`)

## 2. Pre-Implementation Gaps (from Phase 19.5 & 19.6)
| Entity | Pre-19.7 Fields | Gap Identified |
|---|---|---|
| `ApplianceCategory` | `name` (fa), `name_en` (en) | Missing `name_ar`; Arabic UI relied on hardcoded `AR_CATEGORY_BY_SLUG` map in `catalog-i18n.ts` |
| `Appliance` | `name` (fa), `name_en` (en) | Missing `name_ar`; Arabic UI relied on hardcoded `AR_APPLIANCE_BY_FA` map in `catalog-i18n.ts` |
| `ApplianceVariant` | `name` (fa), `name_en` (en), `model_identifier` | Missing `name_ar`; Arabic UI fell back to `name_en` / `model_identifier` |
| `SolarPanel` | `name` (fa), `model_name`, `brand` | Missing both `name_en` and `name_ar`; non-Persian calculator UI only displayed `model_name` |

## 3. Post-Implementation Coverage
All four catalog entities now have consistent `fa` (`name`), `en` (`name_en`), and `ar` (`name_ar`) database fields, deterministic backend API `localized_name` resolution, and frontend localization helpers with zero fabricated translations.

## 4. Non-Catalog / Frozen Scope Preserved
- `Province`, `City` (1,123-city dataset), `SolarZone`, and PSH values were left untouched.
- Approved engineering formulas (`P = E / (PSH * 0.76)`, `B = 1.25 * E * D / V`, `48V`/`12V`), CO₂/tree-equivalent status (`UNAVAILABLE`), and RBAC permissions (`IsCalculatorAdmin`, `product_manager` mismatch) were left untouched.
