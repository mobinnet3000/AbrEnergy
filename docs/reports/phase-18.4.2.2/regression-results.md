# Phase 18.4.2.2 — Regression Results

**Status:** **PASS**

---

## 1. Regression Verification Summary

- **Calculator & Solar Sizing:** All engineering calculator, load builder, solar sizing, server-authoritative calculation, and PDF export tests pass in the 510-test backend suite (`backend-full-pytest.log`).
- **Energy Card & Gamification:** Private Energy Card creation, PNG download, public share link rendering, phone redaction, and anonymous/authenticated ownership isolation pass in both `pytest` and isolated Playwright E2E (`phase-18-4-2-2-security-e2e.spec.ts`).
- **Frontend Auth & Store:** `vitest` (`117` files, `837` tests), `tsc --noEmit` (`0` errors), `npm run lint` (`0` errors), and `npm run build` all pass after removing dead `authApi.refresh`, `tokens`, `setTokens`, and `AuthTokens`.
- **Database & Live Server Isolation:** Dedicated PostgreSQL test DB `abrenv_e2e_test` (`evidence/postgres-isolation-proof.txt`) and isolated ports `8001` / `3001` were used; the live server on port `8000` and primary database were untouched.
