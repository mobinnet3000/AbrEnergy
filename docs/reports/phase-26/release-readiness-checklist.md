# چک‌لیست آماده‌شدن برای انتشار (Release Readiness Checklist) — پس از فاز ۲۶

**تاریخ:** 2026-12-08 | **وضعیت کلی Release Candidate:** **`PASS WITH LIMITATIONS`**

| ردیف | معیار | وضعیت | مسئول / مرجع |
|---|---|---|---|
| 1 | فرمول‌های مهندسی ماشین‌حساب و زون‌های PSH (`Ray`, `Flare`, `Taban`, `Khorshidi`) | `READY` | تاییدشده در کد و تست‌ها (بدون تغییر) |
| 2 | Backend (`manage.py check`, `makemigrations --check`, `660 passed` در `pytest`) | `READY` | تاییدشده در فاز ۲۶ |
| 3 | Frontend (`tsc`: 0 error، `eslint`: 0 error، `vitest`: `126 files / 885 tests passed`، `next build`: موفق) | `READY` | تاییدشده در فاز ۲۶ |
| 4 | ایزوله‌سازی `MEDIA_ROOT` تست برای جلوگیری از تولید ۱۳۵ فایل اضافه در مخزن | `READY` | اصلاح‌شده در فاز ۲۶ |
| 5 | هم‌ترازی دکمه‌های نوشتاری `/admin/seo` برای نقش `analyst` (`UX-02`) | `READY` | اصلاح‌شده در فاز ۲۶ |
| 6 | بازیابی رمز عبور (`FUNC-01`) با پشتیبانی دستی و بدون وعده ایمیلی در UI | `READY (DEFERRED)` | `DEFERRED TO POST-V1 — OWNER APPROVED` |
| 7 | تست‌های E2E مرورگر (Playwright) در محیط ایزوله Staging (`Phase 27`) | `PENDING (ENV)` | نیازمند سرور زنده + دیتابیس آزمایشی مستقل |
| 8 | راه‌اندازی Linux VPS (PostgreSQL، Redis، Nginx، HTTPS، `.env`، `migrate`) توسط مالک (`INF-01`, `INF-04`) | `PENDING (OWNER VPS)` | استقرار توسط شخص مالک (بدون اجبار Docker) |
| 9 | بررسی بصری رندر PDF (`fa`/`ar`/`en`) روی Linux VPS (`INF-03`) | `PENDING (OWNER VPS)` | فونت‌های `Vazirmatn` بسته‌بندی شده‌اند؛ نیازمند چک روی لینوکس |
| 10 | تنظیم Backup/Restore منظم PostgreSQL و `media/` پیش از Go-Live (`INF-04`) | `PENDING (OWNER VPS)` | مستندشده در `vps-readiness-audit.md` |
| 11 | ثبت داده علمی تاییدشده بلوط زاگرس (`ACC-06`) — در صورت نیاز | `OPTIONAL / DEFERRED` | وضعیت فعلی `UNAVAILABLE` / `PENDING` حفظ شده است |
