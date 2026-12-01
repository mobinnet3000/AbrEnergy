# Phase 19.7 — Remaining Blockers

## 1. Official Arabic Translations for Existing/Custom Catalog Records (Content/Owner Input)
- **Status:** Infrastructure complete; content population intentionally left to owner/content team.
- **Details:** Per Phase 19.7 rules, no speculative Arabic translations were fabricated in database migrations. Existing `SolarPanel` records (`AE-620M`, `AE-550M`) and newly added `name_ar` columns default to `""` until populated by an administrator with owner-approved terminology.
- **Runtime Safety:** Deterministic fallback (`name_ar` → `AR_*` seeded map where applicable → `name_en` → `name` / `model_name`) ensures no empty visible labels are ever returned.

## 2. `ApplianceCategory` Dedicated Next.js Admin Page
- **Status:** Documented UI gap (out of Phase 19.7 scope).
- **Details:** `ApplianceCategory` has full `name_ar` support in the database, Django Admin, and `/api/v1/calculator/admin/categories/` API, but no standalone Next.js `/admin/categories` page exists in `abr-energy-frontend/src/app/[locale]/admin/`.

## 3. Carried-Over Frozen / Owner-Decision Items (Untouched in Phase 19.7)
- `product_manager` RBAC mismatch between frontend `CALCULATOR_MANAGER_ROLES` and backend `IsCalculatorAdmin` (explicitly frozen in Phase 19.7).
- Linux container Persian/Arabic PDF font provisioning (`AbrEnergy/docker/Dockerfile` uses `fonts-dejavu-core`).
- Live browser E2E verification against a running full-stack server was not executed in this phase; verification was performed via Vitest + React Testing Library, Django APIClient pytest suite, TypeScript typecheck, ESLint, and Next.js production build.
