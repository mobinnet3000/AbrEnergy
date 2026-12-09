# Phase 22.1 — Playwright E2E Report

**Spec File:** `abr-energy-frontend/e2e/phase-22-1-isometric-edit.spec.ts`  
**Environment:** Isolated Next.js production server (`127.0.0.1:3001`, `NEXT_DIST_DIR=.next-e2e`) + Isolated Django test server (`127.0.0.1:8001`, `config.settings.test`, throttling disabled)

## Results
- **2 / 2 passed** in `13.5s`:
  1. `01: Isometric views, mobile layout, and FA/EN/AR localization` (5.6s) — PASS
  2. `02: Create calculation, open results, click Edit, verify restored TV & Fridge, update qty, recalculate` (4.8s) — PASS

## Evidence Screenshots Captured (`docs/reports/phase-22.1/evidence/`)
1. `01-fa-form-with-appliances.png`
2. `02-fa-isometric-overview.png`
3. `03-fa-isometric-rooftop-detail.png`
4. `04-fa-isometric-interior-detail.png`
5. `05-fa-mobile-isometric.png`
6. `06-fa-edit-restored.png`
7. `07-fa-edit-qty-updated.png`
8. `08-en-calculator-isometric.png`
9. `09-ar-calculator-isometric.png`
