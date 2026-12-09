# Final Remaining Blockers & Release Gates — Batch 03

**Date:** 2026-12-02

## 1. Development Blockers
- **None (`0` code blockers in Batch 03).**

## 2. Open Release Gates & Environmental Blockers
| ID | Item | Status | Exact Reason / Required Action |
|---|---|---|---|
| **RG-01** | Docker / Linux Container Verification | **`BLOCKED / NOT VERIFIED`** | `Get-Command docker` confirmed `docker` is not installed on the Windows host. Must build `AbrEnergy/docker/Dockerfile` on Linux/CI and smoke-test `python-magic` + `libmagic1`, `Pillow`, `Vazirmatn` fonts, PDF, and PNG generation. |
| **RG-02** | Staging / Production Database Migrations | **`DEFERRED TO RELEASE`** | 3 migrations (`users.0003_user_token_version`, `calculator.0011_phase19_analytics_indexes`, `calculator.0012_phase19_7_catalog_multilingual_names`) were intentionally not executed. Must follow backup -> `migrate --plan` -> `migrate` -> integrity checks before Staging/Production. |
| **E2E-01** | Live Playwright Browser E2E & Multi-Viewport Screenshots | **`NOT RUN (ENV BLOCKER)`** | No live Django + Next.js server running against an isolated migrated test DB; dev DB has `RG-02` pending migrations. Run Playwright across 1440px/768px/390px and `fa`/`en`/`ar` in Staging/CI. |
