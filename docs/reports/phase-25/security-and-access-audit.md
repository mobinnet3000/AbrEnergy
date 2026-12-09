# ممیزی امنیت، احراز هویت و کنترل دسترسی (Security & Access Audit) — Phase 25

**تاریخ:** 2026-12-08 | **شاخه:** `master`

---

## ۱. احراز هویت و مدیریت نشست (Authentication & Session Security)

| کنترل امنیتی | وضعیت | شواهد کد و تست |
|---|---|---|
| کوکی `HttpOnly` برای Access و Refresh JWT | `PASS` | `AbrEnergy/apps/users/api/v1/views/auth.py` (`httponly: True`)؛ عدم افشای JWT خام در بدنه JSON |
| محافظت CSRF روی درخواست‌های ناامن | `PASS` | `enforce_csrf(request)` در ثبت‌نام، ورود، Refresh و خروج؛ اندپوینت `/api/v1/auth/csrf/` با `@ensure_csrf_cookie` |
| ابطال Token هنگام خروج (Revocation) | `PASS` | بلک‌لیست کردن Refresh Token و پاک‌سازی کوکی‌ها در `logout` (`auth.py`) |
| پذیرش نکردن Refresh Token در JSON | `PASS` | رد صریح Refresh Token در بدنه JSON (`auth.py` خط ۲۱۳-۲۱۴) |
| Rate Limiting روی مسیرهای احراز هویت | `PASS` | `AuthAnonRateThrottle` در `auth.py`؛ در Production نیازمند Redis مشترک بین Gunicorn Workerها (`config/settings/production.py`) |
| نشست مهمان و مالکیت `CalculationHistory` | `PASS` | `apps/calculator/session.py`؛ جداسازی نشست مهمان و مالکیت رکوردها در `test_phase18_4_2_hardening_and_isolation.py` و `test_phase18_4_security_auth_audit.py` |
| جلوگیری از IDOR و حفاظت اطلاعات شخصی | `PASS` | بررسی مالکیت در `CalculationHistory` و `EnergyCard`؛ تست `test_phase18_3_security_privacy_env.py` |
| بازیابی رمز عبور (`FUNC-01`) | `UNAVAILABLE` | `password_reset_request` در `auth.py` خط ۴۶۰-۴۷۶ عمداً `501 Not Implemented` برمی‌گرداند |
| حذف حساب کاربری | `PARTIAL (UI)` | اندپوینت `DELETE /api/v1/users/me/` موجود است اما دکمه UI در `/dashboard/profile` ندارد (`UX-03`) |
| XSS / HTML Sanitization و فایل‌های آپلود | `PASS` | استفاده از `bleach` در Backend و `dompurify` در Frontend؛ استفاده از `python-magic` برای بررسی فایل‌های آپلودی |
| تنظیمات اجباری Production | `VERIFIED IN CODE` | `config/settings/production.py` (`DEBUG=False`، `assert_production_secret(SECRET_KEY)`، `SECURE_SSL_REDIRECT`، `HSTS`، `SESSION_COOKIE_SECURE`، `CSRF_COOKIE_SECURE`) |

---

## ۲. نقش‌ها و ماتریس دسترسی واقعی (RBAC)

نقش‌های تعریف‌شده در `AbrEnergy/apps/users/choices.py` (`UserRole`):
1. `super_admin`
2. `website_admin`
3. `content_manager`
4. `product_manager`
5. `support_manager`
6. `seo_manager`
7. `analyst`
8. `engineer`
9. `customer`
10. به همراه کاربر مهمان (`Anonymous`)

### تطابق Backend (`permissions.py`) و Frontend (`admin-permissions.ts`, `navigation.ts`)
- **مدیریت کاربران و تنظیمات سایت:** فقط `super_admin` (`IsSuperAdmin`، `canManageUsers`، `canManageSiteSettings`).
- **تحلیل‌گر (`analyst`):** فقط مجوز خواندن در لاگ فعالیت (`IsActivityLogViewer`)، آمار (`IsAnalyticsViewer` محدود به `GET/HEAD/OPTIONS`) و منابع مجاز `IsStaffOrAnalyst`. هرگونه درخواست نوشتاری در Backend با `403` مسدود می‌شود.
- **مورد جزئی UI (`UX-02`):** در صفحه `/admin/seo` دکمه‌های افزودن و حذف کلمه کلیدی برای نقش `analyst` در رابط کاربری مخفی نمی‌شوند؛ با این حال Backend همچنان درخواست نوشتاری را مسدود می‌کند و هیچ ریسک امنیتی واقعی وجود ندارد.
- **مشتری (`customer`) و مهمان (`Anonymous`):** دسترسی به پنل `/admin/*` در Backend و Frontend مسدود است.
- **شواهد تست RBAC:** تمامی تست‌های `test_phase12_27_rbac.py`، `test_phase12_28_rbac_comprehensive.py`، `test_phase12_35_functional_security_audit.py`، `test_phase12_37_security_rbac_remediation.py`، `test_phase18_4_2_2_2_auth_hardening.py`، `test_phase18_4_2_2_auth_security.py` و `admin-permissions.test.ts` با موفقیت پاس شده‌اند.
