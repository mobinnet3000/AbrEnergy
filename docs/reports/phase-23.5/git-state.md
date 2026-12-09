# Phase 23.5 — Git State & Modified Files

**Date:** 2026-12-08  
**Branch:** `master` (`098c0f7 phase 19.7`)  
**Git Policy Compliance:** No `git reset`, `git clean`, `git checkout`, `git commit`, `git push`, `git merge`, or deploy was executed. All pre-existing user changes were preserved.

---

## 1. Files Modified in Phase 23.5

1. `AbrEnergy/requirements/production.txt`
   - Added `bleach>=6.0,<7.0` to match `AbrEnergy/requirements/base.txt` (required at import time by `AbrEnergy/apps/core/sanitizer.py`).
2. `abr-energy-frontend/src/components/calculator/isometric/IsometricApplianceSvgs.tsx`
   - Fixed lines 290–291 where `<line x1={isoPt(...)} x2={isoPt(...)}>` passed `"x,y"` strings instead of `iso(...)[0]`, eliminating browser SVG console errors caught by `phase-19-4-calculator-e2e.spec.ts`.

---

## 2. Files Created in Phase 23.5 (Reports)

- `docs/reports/phase-23.5/deferred-items-closure.md`
- `docs/reports/phase-23.5/e2e-regression.md`
- `docs/reports/phase-23.5/migration-closure.md`
- `docs/reports/phase-23.5/docker-linux-verification.md`
- `docs/reports/phase-23.5/pdf-production-verification.md`
- `docs/reports/phase-23.5/security-regression.md`
- `docs/reports/phase-23.5/operations-readiness.md`
- `docs/reports/phase-23.5/release-gate.md`
- `docs/reports/phase-23.5/git-state.md`
- `docs/reports/phase-23.5/final-report-fa.md`

*(Note: Local dev `AbrEnergy/db.sqlite3` was used to host temporary E2E test users during live Playwright verification; `db.sqlite3` is gitignored and Production databases were untouched.)*
