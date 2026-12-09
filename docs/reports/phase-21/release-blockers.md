# Phase 21 — Release Blockers & Open Decisions

## 1. Development Defects
- **0 open development defects** in the approved Phase 21 scope.
- 1 defect discovered during Phase 21 visual inspection (`card_image.py` mixed Persian/English shaping in `en` mode) was fixed and covered by a regression test.

## 2. Environmental / Release Blockers

| ID | Gate | Status | Details & Required Action |
|---|---|---|---|
| **RG-01** | **Docker / Linux Container Verification** | **`BLOCKED / NOT VERIFIED`** | `docker` is not installed on the Windows host (`The term 'docker' is not recognized`). Must build and smoke-test the production Docker image on Linux/CI to verify `python-magic` + `libmagic1`, Pillow, `Vazirmatn` font discovery, PDF, PNG, and Gunicorn startup. |
| **RG-02** | **Pending Migrations on Dev / Staging / Production DB** | **`OWNER DECISION REQUIRED`** | 3 migrations (`calculator.0011_phase19_analytics_indexes`, `calculator.0012_phase19_7_catalog_multilingual_names`, `users.0003_user_token_version`) are pending on the dev DB and intentionally not applied during Phase 21. Must be executed with backup -> `migrate --plan` -> `migrate` on Staging/Production. |

## 3. Non-Blocking Maintenance Notes
- Legacy `abr-energy-frontend/e2e/phase-19-4-calculator-e2e.spec.ts` expects the PDF button to remain visible after `Reset Defaults` (superseded by Phase 20.5 stale result invalidation) and `playwright.config.ts` defaults to `127.0.0.1:3000` instead of `localhost:3000`.
- `abr-energy-frontend/locales/en.json` has 20 extra keys not present in `fa.json` or `ar.json`.
