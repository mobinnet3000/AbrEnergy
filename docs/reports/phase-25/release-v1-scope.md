# محدوده قطعی پیشنهادی نسخه اول (Release v1 Scope & Feature Freeze) — Phase 25

**تاریخ:** 2026-12-08 | **شاخه:** `master`

---

## ۱. جدول تثبیت قابلیت‌ها (Feature Freeze)

| قابلیت / بخش | وضعیت پیشنهادی در v1 | توضیح و شرط پذیرش |
|---|---|---|
| هسته ماشین‌حساب خورشیدی (انتخاب شهر/زون، مصرف‌کننده‌ها، پنل، محاسبه بار/باتری/آرایه) | `INCLUDED IN V1` | فرمول‌های تاییدشده مالک بدون تغییر |
| داده‌های شهرها و ۴ زون رسمی PSH (`Ray`, `Flare`, `Taban`, `Khorshidi`) | `INCLUDED IN V1` | منطبق با `psh_zones.py` و `psh-zones.ts` |
| تاریخچه و ویرایش محاسبات (`?edit=`) | `INCLUDED WITH LIMITATION` | دکمه حذف مستقیم محاسبه در UI تاریخچه موجود نیست (`UX-03`) |
| خروجی PDF سه‌زبانه (`fa`/`ar`/`en`) | `INCLUDED WITH LIMITATION` | در Windows تایید شده؛ رندر فونت روی Linux VPS مقصد باید پیش از Go-Live چک شود (`INF-03`) |
| Energy Card و اشتراک‌گذاری عمومی با توکن و دانلود PNG | `INCLUDED WITH LIMITATION` | معادل بلوط زاگرس تا ورود داده علمی تاییدشده `UNAVAILABLE` نمایش داده می‌شود (`ACC-06`) |
| Visualization ایزومتریک ساختمان و تجهیزات | `INCLUDED WITH LIMITATION` | نمایش سقف حداکثر با ۱۲ پنل نمادین (`ACC-02`) |
| ثبت‌نام، ورود، خروج، Refresh Cookie، تغییر رمز عبور | `INCLUDED IN V1` | بر پایه `HttpOnly` JWT و CSRF |
| بازیابی ایمیلی رمز عبور (`FUNC-01`) | `OWNER DECISION REQUIRED` | یا اتصال SMTP پیش از v1 یا انتقال رسمی به Post-v1 با پشتیبانی دستی ادمین |
| حذف حساب کاربری از UI (`/dashboard/profile`) | `DEFERRED TO POST-V1` | API موجود است (`UX-03`)؛ کاربر در v1 می‌تواند از پشتیبانی درخواست دهد |
| پنل مدیریت و RBAC (۹ نقش + مهمان) | `INCLUDED IN V1` | کنترل دسترسی Backend کامل و تست‌شده |
| داشبورد آمار (`/admin/analytics`) و خروجی اکسل | `INCLUDED WITH LIMITATION` | متریک خطاهای محاسبه `UNAVAILABLE` نمایش داده می‌شود (`ACC-01`) |
| مدیریت سئو (`/admin/seo`) | `INCLUDED WITH LIMITATION` | متن‌های داخلی فارسی ثابت (`UX-01`)، دکمه‌های نوشتار برای `analyst` در UI مخفی نیست (`UX-02`)، Integrations نمایشی (`ENH-02`) |
| صفحه ویژگی‌های محصولات (`/admin/products/attributes`) | `DISABLED / NOT AVAILABLE` | در منو با `disabled: true` غیرفعال است (`ACC-04`) |
| صفحات عمومی و محتوایی (صفحه اصلی، محصولات، خدمات، پروژه‌ها، مقالات، گالری، دانلودها، تماس، پورتفولیو) | `INCLUDED IN V1` | سه‌زبانه و متصل به CMS |
| بومی‌سازی `fa` / `ar` / `en` | `INCLUDED WITH LIMITATION` | سیاست نام لاتین زون‌ها در عربی (`ACC-05`) و اعداد `en-US` در `StatusDonutChart` (`ACC-03`) |
| کنترل UI برای `maintenance_mode` و فیلتر/صفحه‌بندی Activity Log | `DEFERRED TO POST-V1` | `ENH-01`, `ENH-03` |
| Odoo Integration، Premium، Lead Generation، Billing، Subscription، On-Grid/Hybrid تاییدنشده | `DISABLED / NOT AVAILABLE` | خارج از محدوده نسخه اول |
