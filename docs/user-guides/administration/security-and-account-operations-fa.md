# راهنمای عملیات امنیتی و حساب‌های کاربری (Security & Account Operations)

## ۱. نقش‌های مجاز واقعی
- **مدیریت کاربران و نقش‌ها:** فقط `super_admin` (`/admin/users`).
- **مشاهده لاگ فعالیت‌ها (`ActivityLog`):** `super_admin`، `website_admin` و `analyst` (`IsActivityLogViewer` — کاملاً فقط‌خواندنی).
- **عملیات امنیتی شخصی (تغییر رمز عبور):** همه کاربران احرازهویت‌شده در `/dashboard/profile`.

---

## ۲. مسیر واقعی UI و API
- **لاگ فعالیت‌ها:** `/[locale]/admin/activity-log` (`GET /api/v1/admin/activity-log/`)
- **تغییر رمز عبور:** `/[locale]/dashboard/profile` (`POST /api/v1/auth/password-change/`)
- **تمدید توکن و خروج:** `POST /api/v1/auth/refresh/` و `POST /api/v1/auth/logout/`
- **بازیابی رمز عبور:** `/[locale]/forgot-password` (`POST /api/v1/auth/password-reset/`)

---

## ۳. تفکیک عملیات خواندنی و تغییردهنده
- **خواندنی:** مشاهده فهرست رویدادهای `ActivityLog` (شامل `action`, `model_name`, `object_repr`, `user_email`, `timestamp`, `ip_address`) بدون فیلتر یا ویرایش در UI.
- **تغییردهنده:** تغییر رمز عبور شخصی (افزایش `token_version` و ابطال فوری تمام توکن‌های JWT قبلی)، تغییر نقش یا وضعیت فعال/غیرفعال کاربر توسط `super_admin`.

---

## ۴. سازوکار احراز هویت و نشست‌ها
- احراز هویت بر پایه `CookieJWTAuthentication` با کوکی‌های `HttpOnly` و محافظت `CSRF` است (عمر پیش‌فرض `Access Token` برابر **۱۵ دقیقه** و `Refresh Token` برابر **۷ روز**).
- تغییر رمز عبور یا تغییر وضعیت حساس باعث ابطال نشست‌های قبلی از طریق `token_version` می‌شود.
- نشست مهمان در ماشین‌حساب با کوکی امضاشده `abarenergy_anon_session` (اعتبار پیش‌فرض ۳۰ روز، ذخیره هش SHA-256 در `AnonymousSession`) ایزوله می‌شود.

---

## ۵. محدودیت‌های شناخته‌شده و عملیات ناموجود
1. **بازیابی رمز عبور با ایمیل (`501 Stub`):** اندپوینت `POST /api/v1/auth/password-reset/` ایمیل بازیابی ارسال نمی‌کند و صرفاً درخواست را در `ActivityLog` ثبت کرده و کد `501` برمی‌گرداند؛ صفحه `/forgot-password` نیز پیام عدم دسترسی بازیابی رمز را نمایش می‌دهد. بنابراین بازیابی رمز فراموش‌شده باید از طریق ادمین (`super_admin`) پیگیری شود.
2. **حذف حساب در UI:** دکمه حذف حساب در `/dashboard/profile` و `/admin/users` وجود ندارد (ناشناس‌سازی کاربر فقط از طریق API `DELETE /api/v1/users/me/` یا `DELETE /api/v1/admin/users/<id>/` ممکن است).

---

## ۶. پاک‌سازی دوره‌ای داده‌های منقضی (CLI)
- دستور `python manage.py cleanup_expired_data` (به‌صورت پیش‌فرض `dry-run` و با `--apply` اجرایی) برای پاک‌سازی توکن‌های لغوشده کارت انرژی، شماره‌های تاییدنشده، سشن‌های مهمان منقضی و لاگ‌های قدیمی بر اساس `DATA_RETENTION_POLICY` در سرور وجود دارد.

---

## مستندات مرتبط
- [راهنمای مدیر ارشد سیستم (`super_admin`)](../roles/super-admin-fa.md)
- [خلاصه دسترسی نقش‌ها](../roles/role-access-summary-fa.md)
- [ماتریس جامع نقش‌ها و مجوزها](../role-matrix-fa.md)
- [مرجع فنی نقش‌ها و مجوزها](../../reference/roles-and-permissions-reference-fa.md)
