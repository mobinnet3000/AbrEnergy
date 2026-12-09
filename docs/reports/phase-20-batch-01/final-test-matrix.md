# ماتریس نهایی تست‌ها و شواهد (Batch 01 Final Sign-off)

**تاریخ:** 2026-12-02

## ۱. تست‌های Backend (`pytest`)
| مجموعه تست | تعداد تست | نتیجه | Exit Code | فایل Evidence |
|---|---|---|---|---|
| Phase 20 PSH Zones & Cities (`test_phase20_psh_zones_and_cities.py`) | 32 | **32 passed** | `0` | `evidence/pytest-phase20.log` |
| Phase 19.9 PDF & Fonts (`test_phase19_9_pdf_fonts.py`) | 16 | **16 passed** | `0` | `evidence/pytest-phase19-9-pdf.log` |
| کل مجموعه تست Backend (`python -m pytest`) | 644 | **644 passed** | `0` | `evidence/pytest-full.log` |

## ۲. تست‌های Frontend (`TypeScript`, `Vitest`, `ESLint`, `Next.js Build`)
| بررسی / تست | جزئیات | نتیجه | Exit Code | فایل Evidence |
|---|---|---|---|---|
| TypeScript (`npx tsc --noEmit`) | بررسی کامل انواع | **0 errors** | `0` | `evidence/frontend-tsc.log` |
| تست‌های هدفمند زون و i18n (`zones-crud.test.tsx`, `phase-20-psh-zones-and-cities.test.tsx`) | 2 test files / 15 tests | **15 passed** | `0` | `evidence/vitest-zones.log` |
| کل مجموعه تست Vitest (`npx vitest run`) | 122 test files / 873 tests | **873 passed** | `0` | `evidence/vitest-full.log` |
| ESLint (`npm run lint`) | کل پروژه فرانت‌اند | **0 errors** (53 pre-existing warnings) | `0` | `evidence/frontend-lint.log` |
| Production Build (`npm run build`) | Next.js 15.5.21 | **Compiled successfully** | `0` | `evidence/frontend-build.log` |

## ۳. بررسی وابستگی‌ها و محیط
| بررسی | نتیجه | Exit Code | توضیح / فایل Evidence |
|---|---|---|---|
| Import وابستگی‌های اصلی Python | **PASS** (`openpyxl 3.1.5`, `Pillow 12.3.0`, `reportlab 5.1.0`, `jdatetime 6.0.1`, `versatileimagefield.fields`) | `0` | `evidence/dependency-imports.log` |
| `python -m pip check` (میزبان ویندوز) | **NOT PASSED** | `1` | `django-versatileimagefield 3.1 requires python-magic, which is not installed.` (روی ویندوز `python-magic-bin 0.4.14` نصب است؛ `evidence/pip-check.log`) |
| `makemigrations --check --dry-run` | **No changes detected** | `0` | مدل‌ها با Migrationها هم‌خوانند |
| Docker / Linux Smoke Test (`RG-01`) | **BLOCKED / NOT VERIFIED** | N/A | Docker روی میزبان ویندوز نصب نیست |
