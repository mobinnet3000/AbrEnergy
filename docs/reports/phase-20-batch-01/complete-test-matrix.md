# Complete Test Matrix (Batch 01 Closure Review — 2026-12-02)

| Suite / Command | Scope | Result | Evidence Log |
|---|---|---|---|
| `python -m pytest apps/calculator/tests/test_phase19_9_pdf_fonts.py apps/calculator/tests/test_phase19_6_pdf_rtl.py -v` | Phase 20.1 PDF/Font/RTL | **30 passed** (`0.72s`) | `docs/reports/phase-20.1/evidence/pytest-phase20.1.log` |
| Corrected PDF smoke script (`fa`, `ar`, `en`, `lithium` / `48V`) | Phase 20.1 PDF Smoke (Windows) | **Passed** (`fa`: 36,236 B, `ar`: 35,964 B, `en`: 24,182 B; `Vazirmatn` Regular & Bold) | `docs/reports/phase-20.1/evidence/pdf-smoke-local.log` |
| `python -m pytest apps/calculator/tests/test_phase20_psh_zones_and_cities.py -k "TestPhase20OfficialPSHZones" -v` | Phase 20.2 Zone & Boundary Tests | **27 passed** (1 def + 13 boundary + 13 invalid) | `docs/reports/phase-20.2/evidence/pytest-phase20.2.log` |
| `python -m pytest apps/calculator/tests/test_phase20_psh_zones_and_cities.py -v` | Phase 20.2 & 20.3 Combined File | **31 passed** (`11.40s`) (27 zone/boundary + 4 integration/Excel/conflict/PDF) | `docs/reports/phase-20.3/evidence/pytest-phase20.3.log` |
| `python -m pytest apps/calculator/tests/ -q --tb=short` | Full Calculator Backend | **241 passed** (`20.10s`) | `docs/reports/phase-20-batch-01/evidence/pytest-calculator.log` |
| `python -m pytest -q --tb=short` | Full Backend Suite | **643 passed** (`35.39s`) | `docs/reports/phase-20-batch-01/evidence/pytest-full.log` |
| `npx tsc --noEmit` | Frontend TypeScript | **0 errors** | `docs/reports/phase-20-batch-01/evidence/tsc-check.log` |
| `npx vitest run src/__tests__/calculator/ src/app/[locale]/admin/zones/zones-crud.test.tsx` | Frontend Calculator & Admin Zones | **44 passed** (8 files, `8.83s`) | `docs/reports/phase-20-batch-01/evidence/vitest-calculator.log` |
| `pip check` (Windows host, Python 3.14.6) | Dependency Consistency | **Exited 1** (`django-versatileimagefield 3.1 requires python-magic`; `Pillow 12.3.0` vs `>=10.3,<10.4`) | Executed in closure review |
| Docker Linux Build & Smoke Run | Phase 20.1 Linux/Docker | **BLOCKED / NOT VERIFIED** (`docker` not installed, no WSL distro) | `docs/reports/phase-20.1/linux-docker-validation.md` |
