# گزارش پوشش مستندات توسعه‌دهندگان (Developer Documentation Coverage) — Phase 24.3

**تاریخ:** 2026-12-08  
**مسیر هدف:** `docs/developer-guides/` (۱۴ سند الزامی)

| ردیف | نام فایل | وضعیت | موارد تاییدشده از کد و پیکربندی |
|---|---|---|---|
| ۱ | `project-overview-fa.md` | تکمیل‌شده | ساختار مخزن و پشته فنی از `package.json` و `requirements/` |
| ۲ | `architecture-fa.md` | تکمیل‌شده | ۱۲ اپ Django، App Router، معماری Decoupled و نبود Dockerfile فرانت‌اند |
| ۳ | `backend-development-fa.md` | تکمیل‌شده | `config/`, `apps/`, دستورات `manage.py` تاییدشده |
| ۴ | `frontend-development-fa.md` | تکمیل‌شده | `next.config.ts`, `package.json` scripts, `admin-permissions.ts` |
| ۵ | `api-reference-fa.md` | تکمیل‌شده | قرارداد `/api/v1/`، `CookieJWTAuthentication`، نرخ‌های Throttling |
| ۶ | `authentication-and-authorization-fa.md` | تکمیل‌شده | `UserRole` ۹گانه، ۱۳+ کلاس مجوز، `token_version` |
| ۷ | `database-and-migrations-fa.md` | تکمیل‌شده | PostgreSQL/SQLite، نبود `PROTECT`، `pytest.ini` و وضعیت `NOT VERIFIED` تولید |
| ۸ | `testing-and-quality-fa.md` | تکمیل‌شده | `pytest`, `vitest`, `tsc`, `lint`, `playwright.config.ts` و نتایج فاز ۲۳.۵ |
| ۹ | `i18n-and-rtl-development-fa.md` | تکمیل‌شده | `i18n/config.ts`, `middleware.ts`, Fallback عربی و محدودیت `/admin/seo` |
| ۱۰ | `pdf-and-fonts-fa.md` | تکمیل‌شده | `pdf_service.py`, `card_image.py`, `Vazirmatn`, وضعیت `NOT VERIFIED` لینوکس |
| ۱۱ | `environment-and-configuration-fa.md` | تکمیل‌شده | متغیرهای `settings/*.py` و `NEXT_PUBLIC_*` با Placeholder امن |
| ۱۲ | `logging-and-monitoring-fa.md` | تکمیل‌شده | `/api/v1/health/`, `ActivityLog`, Sentry اختیاری در `production.py` |
| ۱۳ | `deployment-and-rollback-fa.md` | تکمیل‌شده | ماتریس صریح Windows/Linux/Docker/Staging/Production و موانع فاز ۲۳.۵ |
| ۱۴ | `maintenance-and-contribution-fa.md` | تکمیل‌شده | دستورات نگهداری CLI و چک‌لیست PR |

**جمع‌بندی:** ۱۴/۱۴ سند توسعه‌دهندگان بدون افشای هیچ مقدار محرمانه (`.env` واقعی) و با حفظ کامل وضعیت‌های `NOT VERIFIED` فاز ۲۳.۵ ایجاد شدند.
