# Phase 20.6 — Test Results

| Suite | Command | Result | Exit Code | Evidence |
|---|---|---|---|---|
| Backend History, Analytics, PDF, Card & Privacy | `python -m pytest apps/calculator/tests/test_phase18_energy_card_gamification.py apps/calculator/tests/test_phase18_3_security_privacy_env.py apps/calculator/tests/test_phase18_4_security_auth_audit.py apps/calculator/tests/test_phase18_4_2_hardening_and_isolation.py apps/calculator/tests/test_phase19_6_pdf_rtl.py apps/calculator/tests/test_phase19_9_pdf_fonts.py apps/calculator/tests/test_phase19_analytics.py -v` | **100 passed** | `0` | `evidence/pytest-phase20-6.log` |
| Frontend Dashboard, Analytics & Energy Card | `npx vitest run src/components/dashboard/phase-12-41-dashboard.test.tsx src/app/[locale]/admin/analytics/page.test.tsx src/components/calculator/EnergyCardVisual.test.tsx` | **16 passed** (3 files) | `0` | `evidence/vitest-phase20-6.log` |
