# گزارش ممیزی هم‌خوانی بین‌اسنادی (Cross-Document Consistency Audit) — Phase 24.4

**تاریخ:** 2026-12-08  
**دامنه ممیزی:** ۶۹ فایل فعال مستندات (`docs/README.fa.md`، `role-matrix-fa.md`، `i18n-fallback-policy.md`، ۱۰ راهنمای نقش + خلاصه + فهرست نقش‌ها، ۱۴ راهنمای قابلیت، ۱۰ راهنمای مدیریت، ۸ راهنمای عیب‌یابی، ۱۴ راهنمای توسعه، ۸ مرجع فنی) در تطبیق با کد منبع فعلی و گزارش‌های فاز ۲۳.۵.

---

## ۱. جدول تطبیق ۲۰ محور کلیدی

| # | محور بررسی | وضعیت در مستندات فعال | منبع حقیقت در کد / گزارش مرجع | نتیجه ممیزی |
|---|---|---|---|---|
| 1 | **وضعیت ماشین‌حساب خورشیدی** | فعال و کامل (Off-Grid) با نمای ایزومتریک، PDF و کارت انرژی؛ بدون هیچ ادعای معوق بودن فاز ۱۲.۳۶ | `AbrEnergy/apps/calculator/`، `phase-23.5/release-gate.md` | **PASS (هم‌خوان)** |
| 2 | **گردش کار محاسبه مشتری** | انتخاب لوازم/واریانت‌ها، شهر/PSH، پنل و روزهای پشتیبانی -> ارسال به `POST /api/v1/calculator/off-grid/` -> صفحه نتایج و ویرایش `?edit=` | `calculator/page.tsx`، `solar-calculator-fa.md` | **PASS (هم‌خوان)** |
| 3 | **زبان‌های پشتیبانی‌شده (`fa`/`ar`/`en`)** | سه‌زبانه رسمی: فارسی (`fa`, RTL)، عربی (`ar`, RTL)، انگلیسی (`en`, LTR) | `AbrEnergy/config/settings/base.py`، `i18n/config.ts` | **PASS (هم‌خوان)** |
| 4 | **نام‌ها و مرزهای ۴ زون PSH** | `Ray` (`PSH < 5.5`)، `Flare` (`5.5 <= PSH < 6.0`)، `Taban` (`6.0 <= PSH <= 6.5`)، `Khorshidi` (`PSH > 6.5`)؛ بدون تغییر و یکسان در همه راهنماها | `AbrEnergy/apps/calculator/psh_zones.py` | **PASS (هم‌خوان)** |
| 5 | **اطلاعات پنل‌های خورشیدی تاییدشده** | مدیریت پنل‌ها از `/admin/calculator-catalog` و محاسبه تعداد پنل با `ceil(P / panel_w)` | `psh_zones.py` / `services.py` / `solar-panels-and-system-settings-fa.md` | **PASS (هم‌خوان)** |
| 6 | **فرمول‌های محاسباتی تاییدشده** | `B = 1.25 × E × D / V`، `P = E / (PSH × 0.76)`، تعداد پنل `ceil(P / panel_w)` | `business-rules-reference-fa.md`، `solar-calculator-fa.md` | **PASS (هم‌خوان)** |
| 7 | **فرض‌های ولتاژ باتری** | لیتیومی: `V = 48`؛ اسید-سرب: `V = 12` | `solar-panels-and-system-settings-fa.md`، `business-rules-reference-fa.md` | **PASS (هم‌خوان)** |
| 8 | **عمر Access Token و Refresh Token** | Access Token: **۱۵ دقیقه** (`JWT_ACCESS_TOKEN_LIFETIME_MINUTES = 15`)؛ Refresh Token: **۷ روز** (`JWT_REFRESH_TOKEN_LIFETIME_DAYS = 7`)؛ بدون ادعای قدیمی ۳۰ دقیقه‌ای | `AbrEnergy/config/settings/base.py` (`SIMPLE_JWT`) | **PASS (هم‌خوان)** |
| 9 | **احراز هویت و رفتار نشست‌ها** | کوکی `HttpOnly` + هدر `X-CSRFToken`؛ هیچ توکنی در `localStorage` ذخیره نمی‌شود | `frontend-development-fa.md`، `authentication-and-authorization-fa.md` | **PASS (هم‌خوان)** |
| 10 | **رفتار نشست ناشناس (Anonymous)** | محاسبه مهمان آزاد است و سابقه نشست ناشناس با `X-Session-ID` مدیریت می‌شود | `anonymous-user-fa.md`، `role-matrix-fa.md` | **PASS (هم‌خوان)** |
| 11 | **نام نقش‌ها و مجوزها** | دقیقاً ۹ نقش احرازشده در `UserRole` (`super_admin`, `website_admin`, `content_manager`, `product_manager`, `support_manager`, `seo_manager`, `engineer`, `analyst`, `customer`) + مهمان (`Anonymous`)؛ بدون `corporate_customer` | `AbrEnergy/apps/users/choices.py`، `permissions.py` | **PASS (هم‌خوان)** |
| 12 | **ناوبری ادمین و آنالیتیکس BI** | پوشش `/admin/analytics`، `/admin/calculator-catalog`، `/admin/zones`، `/admin/appliances` و محدودیت `UNAVAILABLE` برای `failed_calculations` / `completion_rate` | `navigation.ts`، `analytics-and-reporting-fa.md` | **PASS (هم‌خوان)** |
| 13 | **تولید PDF و فونت‌ها** | استفاده از فونت‌های `Vazirmatn` تاییدشده در Windows؛ رندر در کانتینر Linux همچنان `NOT VERIFIED` (`INF-03`) | `pdf-and-fonts-fa.md`، `release-gate.md` | **PASS (هم‌خوان)** |
| 14 | **حریم خصوصی کارت انرژی** | اشتراک‌گذاری عمومی بدون افشای داده‌های حساس مالک | `energy-card-and-sharing-fa.md`، `release-gate.md` | **PASS (هم‌خوان)** |
| 15 | **بازی‌وارسازی (Gamification)** | دستاوردها و امتیازها در ماشین‌حساب و مدیریت کاتالوگ مستند شده‌اند | `gamification-fa.md`، `catalog-management-fa.md` | **PASS (هم‌خوان)** |
| 16 | **بازیابی رمز عبور** | اندپوینت `POST /api/v1/auth/password-reset/` غیرفعال (`501 Stub`) و نیازمند تصمیم مالک (`FUNC-01`) | `account-and-authentication-fa.md`، `known-limitations-and-deferred-items-fa.md` | **PASS (هم‌خوان)** |
| 17 | **حذف حساب کاربری** | `DELETE /api/v1/users/me/` در Backend موجود است اما در UI `/dashboard/profile` دکمه ندارد (`UX-03`) | `known-limitations-and-deferred-items-fa.md`، `security-and-account-operations-fa.md` | **PASS (هم‌خوان)** |
| 18 | **کنترل‌های غیرفعال و ناموجود UI** | غیرفعال بودن `/admin/products/attributes` (`ACC-04`)، نمایشی بودن تب Integrations سئو (`ENH-02`)، نبود UI برای `maintenance_mode` (`ENH-03`) | `navigation.ts`، `known-limitations-and-deferred-items-fa.md` | **PASS (هم‌خوان)** |
| 19 | **برآوردهای زیست‌محیطی و محدودیت‌ها** | برآورد CO₂ و درخت؛ نبود رکورد `VERIFIED` برای بلوط زاگرس و نمایش `UNAVAILABLE` / `PENDING` (`ACC-06`) | `environmental.py`، `energy-card-and-sharing-fa.md` | **PASS (هم‌خوان)** |
| 20 | **Docker/Linux و آمادگی Production** | تمام اسناد استقرار و `README.fa.md` صراحتاً وضعیت را **`BLOCKED ON INFRASTRUCTURE VERIFICATION`** اعلام می‌کنند (`INF-01..04`) | `deployment-and-rollback-fa.md`، `phase-23.5/release-gate.md` | **PASS (هم‌خوان)** |

---

## ۲. اقدامات اصلاحی انجام‌شده در فاز ۲۴.۴ برای رفع ناهماهنگی ساختاری
1. فایل قدیمی `docs/user-guides/README.md` که هنوز فهرست و لینک‌های فاز ۱۲.۳۶ را داشت به راهنمای کوتاه و به‌روز پوشه تبدیل شد و به `docs/README.fa.md` ارجاع داد.
2. فایل `docs/user-guides/role-matrix-en.md` (متعلق به فاز ۱۲.۳۶) با برچسب صریح **`UPDATE REQUIRED`** علامت‌گذاری شد تا با `role-matrix-fa.md` اشتباه گرفته نشود.
3. در `docs/README.fa.md` تذکر صریح درباره **`BLOCKED ON INFRASTRUCTURE VERIFICATION`** و عدم آمادگی Production درج شد و نسخه (`v24.4`) و تاریخ بازبینی (`2026-12-08`) افزوده شد.
