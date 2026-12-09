# گزارش رگرسیون نهایی امنیت (Security Final Regression) — Phase 27

**تاریخ:** 2026-12-09 | **شاخه:** `master` | **Commit:** `9a67c67`

---

## ۱. تایید کنترل‌های امنیتی در کد و تست‌ها

هیچ مکانیزم امنیتی در فاز ۲۷ تضعیف یا غیرفعال نشده است:

1. **کوکی‌های `HttpOnly` JWT و عدم افشای توکن خام:** در [auth.py](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/AbrEnergy/apps/users/api/v1/views/auth.py#L65-L95)، کوکی‌های Access و Refresh با `httponly=True` و `samesite="Lax"` تنظیم می‌شوند (`secure=not settings.DEBUG`).
2. **حفاظت CSRF:** اعمال `enforce_csrf` در ورود/ثبت‌نام/تمدید/خروج و بررسی عملی هدر `X-CSRFToken` در E2E (`POST /cards/` و `POST /cards/<id>/download/`).
3. **ابطال توکن و `token_version`:** پشتیبانی از `token_blacklist` و افزایش `token_version` هنگام تغییر رمز عبور.
4. **ایزوله‌سازی مالکیت و نشست مهمان:** تاییدشده در E2E (کاربر دوم برای `history` و `energy-card` کاربر اول پاسخ `403`/`404` دریافت کرد) و در `test_phase18_4_2_hardening_and_isolation.py`.
5. **محافظت آخرین `super_admin`:** `check_last_super_admin_violation` با `select_for_update()` در `transaction.atomic()`.
6. **کنترل دسترسی ۹ نقش (RBAC):** کلاس‌های `permissions.py` و `admin-permissions.ts` هم‌تراز هستند؛ رفتار فقط‌خواندنی `analyst` در `/admin/seo` در E2E نیز تایید شد.
7. **بازیابی رمز عبور (`FUNC-01`):** اندپوینت `501` با ثبت `object_id="redacted"` بدون افشای وجود کاربر یا رمز عبور.
8. **حذف حساب (`DELETE /api/v1/users/me/`):** در Backend فعال و بدون تضعیف باقی مانده است.

---

## ۲. پوشش تست‌های امنیتی در رگرسیون فاز ۲۷

تمامی تست‌های امنیتی و RBAC در مجموعه ۶۶۰ تستی `pytest` پاس شدند (Exit Code: `0`، `55.09s`):
- `apps/users/tests/test_phase12_27_rbac.py`
- `apps/users/tests/test_phase12_28_rbac_comprehensive.py`
- `apps/users/tests/test_phase12_35_functional_security_audit.py`
- `apps/users/tests/test_phase12_37_security_rbac_remediation.py`
- `apps/users/tests/test_phase18_4_2_2_auth_security.py`
- `apps/users/tests/test_phase18_4_2_2_2_auth_hardening.py`
- `apps/calculator/tests/test_phase18_3_security_privacy_env.py`
- `apps/calculator/tests/test_phase18_4_2_hardening_and_isolation.py`
- `apps/calculator/tests/test_phase18_4_security_auth_audit.py`
- `apps/core/tests/test_phase12_29_seo_security.py`
