# ماتریس نهایی تست‌ها و شواهد — Batch 02 (Phases 20.4 – 20.6)

**تاریخ:** 2026-12-02

## ۱. تست‌های Backend (`pytest`)
| مجموعه تست | تعداد تست | نتیجه | Exit Code | فایل Evidence |
|---|---|---|---|---|
| Phase 20.4 Catalog, RBAC & Delete Protection | 22 | **22 passed** | `0` | `../phase-20.4/evidence/pytest-phase20-4.log` |
| Phase 20.5 Engineering, Sizing & PSH/Cities | 91 | **91 passed** | `0` | `../phase-20.5/evidence/pytest-phase20-5.log` |
| Phase 20.6 History, Analytics, PDF, Card & Privacy | 100 | **100 passed** | `0` | `../phase-20.6/evidence/pytest-phase20-6.log` |
| کل مجموعه تست Backend (`python -m pytest`) | 649 | **649 passed** | `0` | `evidence/pytest-full.log` |

## ۲. تست‌های Frontend (`TypeScript`, `Vitest`, `ESLint`, `Next.js Build`)
| بررسی / تست | جزئیات | نتیجه | Exit Code | فایل Evidence |
|---|---|---|---|---|
| Phase 20.4 Admin Catalog & RBAC | 3 test files | **17 passed** | `0` | `../phase-20.4/evidence/vitest-phase20-4.log` |
| Phase 20.5 Calculator & User Flow | 10 test files | **51 passed** | `0` | `../phase-20.5/evidence/vitest-phase20-5.log` |
| Phase 20.6 Dashboard, Analytics & Energy Card | 3 test files | **16 passed** | `0` | `../phase-20.6/evidence/vitest-phase20-6.log` |
| TypeScript (`npx tsc --noEmit`) | کل پروژه فرانت‌اند | **0 errors** | `0` | `evidence/frontend-tsc.log` |
| کل مجموعه تست Vitest (`npx vitest run`) | 123 test files | **874 passed** | `0` | `evidence/vitest-full.log` |
| ESLint (`npm run lint`) | کل پروژه فرانت‌اند | **0 errors** (53 warnings) | `0` | `evidence/frontend-lint.log` |
| Production Build (`npm run build`) | Next.js 15.5.21 | **Compiled successfully** | `0` | `evidence/frontend-build.log` |

## ۳. شواهد بصری PDF و Energy Card
- `../phase-20.6/evidence/sample-calculation-fa.pdf` (36,983 bytes — بازبینی تصویری انجام شد)
- `../phase-20.6/evidence/sample-calculation-en.pdf` (25,315 bytes — بازبینی تصویری انجام شد)
- `../phase-20.6/evidence/sample-calculation-ar.pdf` (36,445 bytes — بازبینی تصویری انجام شد)
- `../phase-20.6/evidence/sample-energy-card-fa.png` (53,751 bytes — بازبینی تصویری انجام شد)
- `../phase-20.6/evidence/sample-energy-card-en.png` (45,737 bytes — بازبینی تصویری انجام شد)
- `../phase-20.6/evidence/sample-energy-card-ar.png` (49,179 bytes — بازبینی تصویری انجام شد)
