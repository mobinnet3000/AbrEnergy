# گزارش اعتبارسنجی تست‌های E2E (E2E Validation Report) — Phase 26

**تاریخ:** 2026-12-08 | **وضعیت:** **`NOT EXECUTED (ISOLATED E2E STACK REQUIRED)`**

---

## ۱. بررسی امکان اجرا در فاز ۲۶

فایل پیکربندی [playwright.config.ts](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/abr-energy-frontend/playwright.config.ts) برای اجرا به یک سرور زنده Next.js (`next start`) متصل به یک سرور زنده Django Backend و دیتابیس PostgreSQL دارای داده‌های اولیه (کاربران نقش‌های مختلف، کاتالوگ تجهیزات، پنل‌ها، استان‌ها و شهرها) نیاز دارد.

مطابق قوانین غیرقابل مذاکره فاز ۲۶ (عدم تغییر یا ریسک روی دیتابیس محلی واقعی و عدم اجرای تست بدون محیط ایزوله مطمئن)، اجرای **25 فایل تست E2E** موجود در `abr-energy-frontend/e2e/` در محیط فعلی انجام **نشد** و هیچ نتیجه Pass فرضی ثبت نمی‌شود.

---

## ۲. پوشش فعلی تست‌های خودکار جایگزین (اجراشده در فاز ۲۶)

اگرچه Playwright در مرورگر واقعی روی پشته زنده اجرا نشد، رفتار منطقی و قراردادی تمام سناریوهای کلیدی در سطح تست‌های واحد و یکپارچه (`pytest` و `vitest`) با موفقیت پاس شده‌اند:
- جریان کامل محاسبه‌گر، انتخاب شهر/PSH، تجهیزات و نتایج (`test_engineering_calculator.py`, `test_phase15_load_builder.py`, `test_phase16_solar_sizing.py`, `test_phase17_1_server_authoritative.py`, `test_phase20_psh_zones_and_cities.py`)
- تاریخچه، ویرایش محاسبه و نشست مهمان (`test_phase22_1_edit_snapshot.py`, `test_phase18_4_2_hardening_and_isolation.py`)
- خروجی PDF و Energy Card (`test_phase19_6_pdf_rtl.py`, `test_phase19_9_pdf_fonts.py`, `test_phase18_energy_card_gamification.py`)
- احراز هویت و RBAC (`test_phase12_27_rbac.py`, `test_phase12_37_security_rbac_remediation.py`, `test_phase18_4_2_2_2_auth_hardening.py`, `seo-dashboard.test.tsx`)

---

## ۳. پیش‌نیازهای اجرای E2E در Phase 27 / Staging

پیش از Go-Live نهایی، سناریوهای ۱ تا ۱۵ (Login، Register، Calculator Main Flow، City/PSH، Equipment، Results، History، Editing، PDF Export، Energy Card، Guest Session، Admin Dashboard، RBAC، `fa`/`ar`/`en` و Responsive Viewports) باید در محیط ایزوله Staging با شرایط زیر اجرا شوند:
1. دیتابیس PostgreSQL ایزوله و مستقل (`abrenv_e2e`) با اجرای `migrate` و Seed کامل کاتالوگ/شهرها/کاربران آزمایشی.
2. اجرای سرور Backend روی پورت آزاد (مثلاً `8001`) متصل به `abrenv_e2e`.
3. بیلد و اجرای Frontend با `NEXT_PUBLIC_API_URL` متصل به Backend آزمایشی روی پورت آزاد (مثلاً `3001`).
4. اجرای `PLAYWRIGHT_PORT=3001 npx playwright test` و ثبت گزارش کامل Pass/Fail.
