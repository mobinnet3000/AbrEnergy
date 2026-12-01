# گزارش نهایی فاز ۱۸.۳ — امنیت، حریم خصوصی، مدل‌سازی علمی کربن و اثر زیست‌محیطی (AbarEnergy)

## ۱. خلاصه اجرایی
فاز ۱۸.۳ بر پایه ممیزی فاز ۱۸.۲ با هدف رفع تمام شکاف‌های امنیتی، پیاده‌سازی احراز هویت با کوکی `HttpOnly` و حفاظت `CSRF`، افزودن فرایند امن حذف حساب و ساختار نگهداری داده، جداسازی دانلود PNG خصوصی از شماره تلفن، پژوهش علمی دقیق روی بلوط زاگرس ۱۵ ساله (*Quercus brantii* Lindl.) و طراحی بخش زیست‌محیطی Energy Card اجرا شد.

## ۲. دستاوردهای کلیدی
1. **سخت‌سازی امنیتی (`security-remediation.md`)**:
   - رفع معافیت کاربران واردشده در Rate Limiting (`SEC-01`, `SEC-05`).
   - متمرکزسازی اعتبارسنجی `X-Session-ID` در `apps/calculator/session.py` (`SEC-02`).
   - اعمال بررسی مالکیت `history_id` در `export_calculation_pdf` بدون افشای وجود رکورد (`SEC-04`).
   - رفع Race Condition در Share Token (`select_for_update()` + `UniqueConstraint` شرطی) و گیمیفیکیشن (`SEC-03`, `GAM-01`).
   - حذف fallback ضعیف `Date.now()` در `axios.ts` (`SEC-06`).
2. **احراز هویت با Secure HttpOnly Cookie (`authentication-migration.md`)**:
   - انتقال ذخیره و چرخش JWT Refresh/Access به کوکی‌های `HttpOnly; SameSite=Lax` (`Secure` در Production) با بررسی واقعی `CSRF` در Backend و `withCredentials: true` + `X-CSRFToken` در Frontend، و حذف ذخیره JWT از `localStorage`.
3. **حریم خصوصی، حذف حساب و نگهداری داده (`privacy-and-retention.md`)**:
   - پیاده‌سازی `DELETE /api/v1/users/me/` با تأیید رمز عبور، ابطال توکن‌های اشتراک، پاک‌سازی PII کارت‌ها و ناشناس‌سازی `ActivityLog`.
   - آماده‌سازی دستور `cleanup_expired_data` بدون فعال‌سازی خودکار با مدت‌های تأییدنشده.
   - آزادسازی دانلود PNG خصوصی کارت انرژی از شماره تلفن و افزودن `consent_version` و `revoked_consent_at`.
4. **پژوهش علمی بلوط زاگرس ۱۵ ساله و مدل CO₂ (`environmental-impact-research.md`, `environmental-model-methodology.md`)**:
   - بررسی مقالات پایه (Askari et al. 2017, Mahdavi et al. 2020, FAO AGRIS 2017, Arsalani et al. 2025) و پژوهش تکمیلی نشان داد **داده معتبر سن-۱۵ برای نرخ جذب سالانه CO₂ بلوط ایرانی زاگرس در مقالات داوری‌شده موجود نیست** و تعمیم نرخ درختان بالغ (۴۰ تا ۱۴۵ سال) از نظر علمی نامعتبر است.
   - وضعیت علمی به‌صورت صادقانه **`UNAVAILABLE`** ثبت شد، مدل نسخه‌دار `EnvironmentalFactor` ایجاد گردید و در رابط کاربری سه‌زبانه (`fa/en/ar`) بخش «اثر مثبت زیست‌محیطی» با تصویر اختصاصی بلوط زاگرس ۱۵ ساله و توضیح علمی شفاف (بدون عدد جعلی) پیاده‌سازی شد.
5. **ممیزی PSH و حفظ فرمول‌های مهندسی (`engineering-decisions.md`)**:
   - ثوابت `0.76` و `1.25` دست‌نخورده ماندند و ممیزی ۱,۱۲۳ شهر و ۴ زون بدون تغییر خودسرانه مستند شد.

## ۳. نتایج دروازه‌های کیفیت
- **Backend Pytest**: `483 passed` (0 failed) — [test-results.md](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-18.3/test-results.md)
- **Frontend TypeScript**: `0 errors`
- **Frontend Vitest**: `117 files / 837 passed`
- **Frontend ESLint**: `0 errors`
- **Next.js Production Build**: موفق
- **Playwright E2E Phase 18.3**: `1 passed` در `fa/en/ar` و Mobile به همراه شواهد تصویری در `docs/reports/phase-18.3/evidence/`.
