# Phase 12.36 Final Report — Complete User Documentation, Role Training & Product Knowledge

**Platform:** AbrEnergy (`AbrEnergy` Django 5.2 backend + `abr-energy-frontend` Next.js 15 frontend)  
**Baseline:** `master` @ `161bec0`  
**Date:** 2026-11-12 (22 Aban 1405)  
**Final Verdict:** **COMPLETE (Physically Verified on Disk & Test-Verified)**

---

## 1. Executive Summary

Phase 12.36 delivered a complete, source-verified user, role-training, operational, workflow, and technical documentation package for AbrEnergy. Every document was produced in **both Persian (RTL) and English (LTR)** and in **both Markdown (`.md`) and Microsoft Word (`.docx`)** formats. In strict adherence to project constraints, the solar calculator engine was left untouched and documented as **PENDING CLIENT INPUT**.

---

## 2. Phase Objectives
1. Discover and verify the real platform state, 95 API endpoints, 9 `UserRole` roles, and frontend/backend discrepancies.
2. Author General User Guide, Administrator & Operational Guide, Role Matrix, Feature Inventory, and 9 dedicated role guides.
3. Document end-to-end workflows with Mermaid diagrams, an FAQ/troubleshooting knowledge base, and technical/maintenance documentation.
4. Capture live Playwright Chromium screenshots across public, auth, customer, and all 8 staff roles without polluting persistent DB state.
5. Deliver all files in `.md` and `.docx` in both English (LTR) and Persian (RTL).
6. Run backend/frontend test suites, typecheck, ESLint, production build, E2E tests, and link/asset verification.

---

## 3. Actual Repository Baseline
- **Active Branch:** `master` (`161bec0` — `chore(branding): finalize brand favicon icons and remove next placeholders`).
- **Pre-existing Workspace State:** All prior modified/untracked files were preserved intact.
- **Development DB (`abrenv_db`):** 4 baseline users; temporary screenshot role accounts were deleted immediately after capture (`Remaining users: 4`).

---

## 4. All Discovered Roles
`AbrEnergy/apps/users/choices.py` (`UserRole`) defines **9 authenticated roles** plus **Anonymous Visitor**:  
`super_admin`, `website_admin`, `content_manager`, `product_manager`, `support_manager`, `seo_manager`, `engineer`, `analyst`, `customer`.  
*(Note: `corporate_customer` does not exist in the codebase).*

---

## 5. Role & Permission Analysis
- Backend authority: `AbrEnergy/apps/users/api/v1/permissions.py` and `IsSeoAccess` in `apps/core/api/v1/views/seo.py`.
- **Verified Discrepancies** (logged in `role-matrix-en.md` and `ui-ux-findings-en.md`):
  - Most sidebar links in `navigation.ts` lack `roles` arrays.
  - Authenticated `GET` on `ArticleListView`, `ServiceListView`, and `ProjectListView` bypasses `published`/`active` filtering for any logged-in user.
  - `canManageHomepage` (`seo_manager`) and `canWriteContent` (`product_manager`) expose UI controls rejected with `403` by the backend.

---

## 6. Guides Created (`.md` & `.docx` in FA & EN)
- **Index:** `docs/user-guides/README.md`, `README-fa.{md,docx}`, `README-en.{md,docx}`
- **Core Guides:** `general-user-guide-{fa,en}.{md,docx}`, `role-matrix-{fa,en}.{md,docx}`, `feature-inventory-{fa,en}.{md,docx}`, `admin-operations-guide-{fa,en}.{md,docx}`
- **9 Role Guides (`docs/user-guides/role-guides/`):** `super-admin`, `website-admin`, `content-manager`, `product-manager`, `support-manager`, `seo-manager`, `engineer`, `analyst`, `customer` (each in `-fa.{md,docx}` and `-en.{md,docx}`).
- **FAQ:** `docs/user-guides/faq/faq-{fa,en}.{md,docx}`

---

## 7. Workflows Documented
6 end-to-end workflows documented with Mermaid flowcharts in `docs/user-guides/workflows/workflows-guide-{fa,en}.{md,docx}` (`WF-01` Auth, `WF-02` Content & Homepage Studio, `WF-03` Product Catalog & PDF Downloads, `WF-04` Contacts & Project Inquiries Handoff, `WF-05` SEO/GEO & Activity Audit, `WF-06` Preliminary Calculator).

---

## 8. Technical Documentation Delivered
- `docs/user-guides/technical/technical-documentation-{fa,en}.{md,docx}`
- `docs/user-guides/technical/calculator-deferred-spec-{fa,en}.{md,docx}`
- `docs/user-guides/technical/ui-ux-findings-{fa,en}.{md,docx}`

---

## 9. Screenshot Inventory
**55 live screenshots** captured via Playwright Chromium (`localhost:3000` + `127.0.0.1:8000`) under `docs/user-guides/assets/screenshots/`:
`general/` (14), `customer/` (5), `super_admin/` (6), `website_admin/` (6), `content_manager/` (6), `product_manager/` (4), `support_manager/` (4), `seo_manager/` (4), `engineer/` (3), `analyst/` (3).

---

## 10. Documentation Coverage Matrix
Full role, module, and workflow coverage audit recorded in `docs/reports/phase-12.36/coverage-matrix-{fa,en}.{md,docx}`.

---

## 11. Test Commands & Exact Results
| Suite | Command | Exact Result |
|---|---|---|
| **Backend Pytest** | `python -m pytest` (in `AbrEnergy/`) | **339 passed** in 12.70s (0 failed) |
| **Frontend Vitest** | `npm test` (in `abr-energy-frontend/`) | **102 test files passed, 763 passed** in 73.85s |
| **Playwright E2E** | `npx playwright test --project=desktop e2e/smoke.spec.ts e2e/phase-12.35-admin-e2e.spec.ts e2e/phase-12.35.3-browser-crud.spec.ts` | **18 passed** in 1.1m (0 failed) |

---

## 12. Build & Validation Results
| Check | Command | Exact Result |
|---|---|---|
| **TypeScript Typecheck** | `npm run typecheck` | **PASS** (0 errors) |
| **ESLint** | `npm run lint` | **PASS** (0 errors, 43 warnings) |
| **Next.js Production Build** | `npm run build` | **PASS** (Compiled successfully in 29.3s) |
| **Bilingual DOCX & Link Audit** | `python scripts/build_bilingual_docx.py` + verification script | Verified in Section 19 |

---

## 13. Problems Discovered
1. Draft leak on authenticated `GET` for articles, services, and projects (`UX-SEC-01`).
2. Missing `roles` arrays in `navigation.ts` (`UX-RBAC-02`).
3. `$` currency formatting bug in `/dashboard/calculations` for IRR values (`UX-CALC-03`).
4. Frontend/backend guard mismatches on Homepage Studio and Dashboard Quick Actions (`UX-RBAC-04`, `UX-RBAC-05`).
5. Forgot-password endpoint logs only without sending email (`UX-AUTH-06`).
6. No automated backup/restore scripts and missing frontend/TLS service in `docker-compose.prod.yml`.

---

## 14. Fixes Implemented
Per phase scope, **zero application business logic, calculator formulas, or security policies were modified**. Only the bilingual `.docx` generator (`scripts/build_bilingual_docx.py`) and `docs/` deliverables were added.

---

## 15. Known Limitations
- **PDF Export:** `pandoc` and LibreOffice (`soffice`) are not installed in this Windows environment; per Section 11, rather than delivering broken RTL PDFs, complete editable Markdown (`.md`) and properly configured RTL/LTR Word (`.docx`) files are delivered.

---

## 16. Calculator Items Explicitly Deferred
No formulas were invented or modified. Current placeholder behavior (`calculate_off_grid`) and the 10-point **PENDING CLIENT INPUT** specification list are documented in `calculator-deferred-spec-{fa,en}.{md,docx}`.

---

## 17. UI/UX Findings Reserved for Future Work
All 8 prioritized findings are documented in `ui-ux-findings-{fa,en}.{md,docx}`.

---

## 18. Remaining Tasks (Future Phases)
1. Receive official calculator specs from the client and implement the dedicated calculator phase.
2. Address `UX-SEC-01` through `UX-L10N-08` during the visual/UX polish phase.
3. Implement password-reset email delivery and production backup/TLS deployment hardening.

---

## 19. Final Status & Evidence
- **Phase 12.36 Status:** **COMPLETE**
- All `.md` and `.docx` files (Persian RTL + English LTR), 55 live screenshots, internal links, and test suites were verified on disk.
