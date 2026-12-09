# گزارش نهایی فاز 20.8 — امنیت، حریم خصوصی و کنترل دسترسی (Security, Privacy & Access Control)

**تاریخ:** 2026-12-02  
**وضعیت:** `COMPLETED — READY FOR OWNER REVIEW`

## ۱. خلاصه اجرایی
ممیزی متمرکز امنیتی روی دامنه ماشین‌حساب، نشست‌های ناشناس، کارت انرژی، اشتراک‌گذاری عمومی، کنترل دسترسی مبتنی بر نقش (RBAC)، محدودسازی نرخ درخواست (Throttling) و ایمنی Migrationها انجام شد. یافته‌های سخت‌سازی غیرمسدودکننده ممیزی Batch 02 (بررسی Variantهای فرزند هنگام حذف دستگاه، اتمیک کردن `destroy` و تکمیل پوشش تست RBAC) بدون تغییر سیاست‌های مصوب پیاده‌سازی و با تست‌های هدفمند تأیید شدند.

## ۲. یافته‌های ممیزی امنیتی
- **مدیریت نشست و مالکیت (`session.py` و `axios.ts`):** هدر ناامن `X-Session-ID` به‌طور کامل غیرفعال است و هرگز برای احراز مالکیت پذیرفته نمی‌شود. نشست‌های ناشناس از طریق رکورد سرور-محور `AnonymousSession` (هش SHA-256، انقضا و ابطال) و کوکی `HttpOnly` امضاشده (`abarenergy_anon_session`) با بررسی CSRF در متدهای غیرایمن مدیریت می‌شوند. در Frontend نیز `axios.ts` کلید قدیمی `abarenergy_session_id` را در صورت وجود از `localStorage` پاک می‌کند.
- **RBAC (Backend & Frontend):** تفکیک `IsCalculatorCatalogAdmin` (`product_manager` مجاز به مدیریت کاتالوگ و نشان‌ها) و `IsCalculatorAdmin` (`product_manager` نامجاز برای زون‌ها، استان‌ها و شهرها) و فقط‌خواندنی بودن `analyst` در Backend تأیید و تست‌های صریح برای `categories`, `achievements` و متدهای `PUT/PATCH/DELETE` برای `analyst` اضافه شد.
- **کارت انرژی و اشتراک‌گذاری (`energy_card.py`):** توکن اشتراک‌گذاری به‌صورت هش SHA-256 ذخیره می‌شود (`hash_share_token`)، `PublicEnergyCardSerializer` هیچ PII (شماره تلفن، رضایت‌نامه یا شناسه داخلی) را افشا نمی‌کند و دانلود خصوصی PNG بدون اجبار شماره تلفن فعال است.
- **Throttling (`throttles.py`):** کلاس‌های Throttle تفکیکی برای کاربران ناشناس و احرازهویت‌شده روی خواندن (`60/min`)، عملیات کارت (`15/min`) و مشاهده عمومی (`60/min`) فعال هستند.
- **ایمنی Migrationها (`RG-02`):** هر سه Migration باز (`users.0003_user_token_version`, `calculator.0011_phase19_analytics_indexes`, `calculator.0012_phase19_7_catalog_multilingual_names`) از نوع Additive / Index-only بدون عملیات مخرب هستند و بدون اجرا در این محیط در وضعیت `DEFERRED TO RELEASE` ثبت شدند.

## ۳. تصمیمات نیازمند تایید مالک (بدون اختراع سیاست)
- سیاست‌های نگهداری داده (Data Retention)، بازه حذف خودکار، حذف حساب کاربری (Account Deletion) و انقضای توکن اشتراک‌گذاری کارت انرژی نیازمند تصمیم صریح مالک پروژه هستند و هیچ بازه یا قانون جدیدی در کد اعمال نشد.
