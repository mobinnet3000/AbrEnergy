# Release Readiness Checklist — Batch 03 (Phase 20.9)

**Overall Release Status:** **`NOT PRODUCTION READY`** (Development Complete; Release Gates Open)

## 1. Development Completion (Batch 03)
- [x] Phase 20.7 UX, Gamification & Dashboard audit + KPI count fix
- [x] Phase 20.8 Security, RBAC & Migration safety audit + atomic `destroy` & RBAC tests
- [x] Phase 20.9 QA suite execution & log preservation
- [x] Approved engineering formulas, PSH zones, palette & Arabic fallback preserved

## 2. CI Verification
- [x] Backend `pytest`: 652 passed, 0 failed, 0 skipped
- [x] Frontend `tsc --noEmit`: 0 errors
- [x] Frontend `vitest run`: 123 files, 875 passed, 0 failed
- [x] Frontend `npm run lint`: 0 errors (53 warnings)
- [x] Frontend `npm run build`: succeeded

## 3. Linux / Docker Verification (`RG-01`)
- [ ] **BLOCKED / NOT VERIFIED** on Windows host (`docker` not installed)
- [ ] Build `AbrEnergy/docker/Dockerfile` (`python:3.12-slim`) on Linux/CI
- [ ] Verify `python-magic` + `libmagic1`
- [ ] Verify `Pillow` + `Vazirmatn-Regular.ttf` / `Vazirmatn-Bold.ttf` + `fonts-dejavu-core`
- [ ] Smoke-test PDF & Energy Card PNG generation in Linux container

## 4. Database Migration Gate (`RG-02`)
- [ ] **DEFERRED TO RELEASE** (never run on staging/production during dev batch)
- [ ] Take full PostgreSQL backup before migration
- [ ] Verify migration dependencies (`users.0003` -> `calculator.0011` -> `calculator.0012`)
- [ ] Run `python manage.py migrate --plan` (dry-run inspection)
- [ ] Execute `python manage.py migrate` in exact dependency order
- [ ] Post-migration integrity checks (ORM queries on `User.token_version`, `Appliance.name_ar`, `SolarPanel.name_en/name_ar`, analytics indexes)
- [ ] Confirm rollback/restore plan from pre-migration backup if needed

## 5. Staging Verification & Production Approval
- [ ] Deploy to Staging after `RG-01` and `RG-02` pass
- [ ] Run Playwright E2E suite against migrated Staging/isolated test DB (1440px, 768px, 390px across `fa`/`en`/`ar`)
- [ ] Resolve pending owner policy decisions (retention, account deletion, share token TTL, dynamic achievement rules)
- [ ] Explicit owner sign-off for Production deployment
