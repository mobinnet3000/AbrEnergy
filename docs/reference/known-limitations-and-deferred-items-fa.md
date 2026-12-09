# مرجع محدودیت‌های شناخته‌شده و موارد معوق (Known Limitations & Deferred Items)

این سند تمام محدودیت‌های تاییدشده در کد فعلی و گزارش‌های **فاز ۲۳.۵** و **فاز ۲۴.۲** را بدون حذف یا پنهان‌کاری ثبت می‌کند.

---

## ۱. موانع زیرساختی و استقرار (فاز ۲۳.۵ — `NOT VERIFIED` / `BLOCKED`)
1. **Docker و محیط Linux (`NOT VERIFIED`):** بیلد ایمیج Backend (`AbrEnergy/docker/Dockerfile`) و اجرای پشته `docker-compose.prod.yml` روی لینوکس تست نشده است.
2. **کانتینر Frontend (`BLOCKED`):** پوشه `abr-energy-frontend/` فاقد `Dockerfile` است و در `docker-compose.prod.yml` تعریف نشده است.
3. **رندر PDF در Linux (`NOT VERIFIED`):** تولید PDF با فونت `Vazirmatn` در Windows تایید شده، اما رندر و بازبینی بصری آن در کانتینر Linux انجام نشده است.
4. **محیط Production/Staging (`NOT VERIFIED`):** تنظیم `.env` واقعی، گواهینامه HTTPS، CORS/CSRF دامنه نهایی، اجرای `migrate` روی سرور هدف و تست عملی Backup/Restore انجام نشده‌اند.

---

## ۲. محدودیت‌های تاییدشده قابلیت‌ها و رابط کاربری
1. **صفحه `/[locale]/admin/seo` (`PASS WITH LIMITATIONS`):** ناوبری، مجوز API (`IsSeoAccess`) و جهت RTL/LTR در ۳ زبان کار می‌کنند، اما متن‌های داخلی صفحه فارسی ثابت (Hardcoded) هستند؛ کارت‌های Integrations نیز فقط نمایشی هستند و فیلد اتصال OAuth ندارند. همچنین دکمه‌های نوشتاری برای نقش `analyst` در UI پنهان نشده‌اند (در Backend با `403` مسدود می‌شوند).
2. **بازیابی رمز عبور با ایمیل (`501 Stub`):** اندپوینت `POST /api/v1/auth/password-reset/` ایمیل ارسال نمی‌کند و فقط رویداد را در `ActivityLog` ثبت می‌نماید؛ صفحه `/forgot-password` پیام عدم دسترسی نمایش می‌دهد.
3. **نبود دکمه حذف حساب در UI:** با وجود وجود `DELETE /api/v1/users/me/` در Backend، در `/dashboard/profile` و `/admin/users` دکمه حذف حساب وجود ندارد.
4. **شاخص‌های `UNAVAILABLE` در `/admin/analytics`:** فیلدهای `failed_calculations`، `completion_rate` و `failed_calculations_series` به دلیل عدم ذخیره تلاش‌های ناموفق در `CalculationHistory` به‌طور رسمی `UNAVAILABLE` هستند.
5. **نمای ایزومتریک ماشین‌حساب:** سقف صفحه `/calculator` پیش از محاسبه به‌صورت پیش‌نمایش خط‌چین است و در صفحه نتایج حداکثر ۱۲ پنل بصری روی سقف رندر می‌شود (`MAX_ROOF_VISUAL_PANELS = 12`).
6. **`StatusDonutChart` در داشبورد مشتری:** قالب‌بندی اعداد این نمودار روی `en-US` ثابت است.
7. **آیتم غیرفعال منو:** `/admin/products/attributes` در `navigation.ts` دارای `disabled: true` است و صفحه UI ندارد.
8. **عدم وجود حذف محاسبه یا اعلان در داشبورد UI:** در `/dashboard/calculations` دکمه حذف یا ویرایش مستقیم وجود ندارد (ویرایش از `/calculator/results/[id]` انجام می‌شود) و در `/dashboard/notifications` دکمه حذف اعلان وجود ندارد.
9. **فیلد `maintenance_mode`:** در مدل `SiteSettings` وجود دارد اما در فرم `/admin/settings` کنترلی برای آن پیاده‌سازی نشده است.
10. **دامنه مهندسی ماشین‌حساب:** توان اینورتر، تعداد فیزیکی باتری، هزینه مالی و ROI در موتور فعلی محاسبه نمی‌شوند و شاخص صرفه‌جویی سوخت پیاده‌سازی نشده است.
