# راهنمای آماده‌سازی آدرس‌ها برای دیپلوی (Getting Addresses Ready for Deployment)

این مستند تمام بخش‌هایی از بک‌اند (`AbrEnergy`) و فرانت‌اند (`abr-energy-frontend`) را مشخص می‌کند که هنگام تغییر دامنه یا دیپلوی روی سرور اصلی (یا تغییر آدرس موقت devtunnels) باید به‌روزرسانی شوند.

> **نکته:** در تغییرات فعلی برای اجرای روی پورت فوروارد گیت‌هاب (`devtunnels`)، مقادیر قبلی (`localhost` / `127.0.0.1`) به‌صورت کامنت در کنار مقادیر جدید نگه داشته شده‌اند.

---

## ۱. جدول نگاشت آدرس‌ها

| سرویس | آدرس لوکال قبلی | آدرس فعلی (DevTunnels) | آدرس پیشنهادی برای دامنه اصلی (نمونه) |
| :--- | :--- | :--- | :--- |
| **بک‌اند (Root)** | `http://localhost:8000` | `https://p8110pz2-8000.use2.devtunnels.ms` | `https://api.your-domain.com` |
| **بک‌اند (API v1)** | `http://localhost:8000/api/v1` | `https://p8110pz2-8000.use2.devtunnels.ms/api/v1` | `https://api.your-domain.com/api/v1` |
| **فرانت‌اند (Site)** | `http://localhost:3000` | `https://p8110pz2-3000.use2.devtunnels.ms` | `https://your-domain.com` |

> **توجه:** در دامنه‌های HTTPS واقعی و `devtunnels.ms`، شماره پورت (`:8000` یا `:3000`) در انتهای URL قرار نمی‌گیرد.

---

## ۲. فایل‌های تغییر یافته در بک‌اند (`AbrEnergy`)

### الف) متغیرهای محیطی: `AbrEnergy/.env.example` (و فایل `.env` در سرور)
هنگام استقرار روی سرور اصلی، فایل `.env` را از روی `.env.example` بسازید و مقادیر زیر را روی دامنه اصلی تنظیم کنید:
- `SITE_URL`: آدرس عمومی بک‌اند (بدون `/` انتهایی)
- `ALLOWED_HOSTS`: دامنه(های) مجاز بک‌اند (فقط hostname بدون `https://` و بدون پورت)
- `CORS_ALLOWED_ORIGINS`: آدرس(های) کامل فرانت‌اند با `https://`
- `CSRF_TRUSTED_ORIGINS`: آدرس(های) کامل فرانت‌اند و بک‌اند (برای پنل ادمین و فرم‌ها) با `https://`

### ب) تنظیمات پایه جنگو: `AbrEnergy/config/settings/base.py`
مقادیر پیش‌فرض (fallback) در این خطوط قرار دارند و در صورت نبود `.env` استفاده می‌شوند:
1. **`ALLOWED_HOSTS`** (حدود خط ۲۷): لیست دامنه‌های مجاز برای درخواست به جنگو.
2. **`CORS_ALLOWED_ORIGINS`** (حدود خط ۲۱۴): دامنه فرانت‌اند مجاز برای ارسال درخواست CORS.
3. **`CSRF_TRUSTED_ORIGINS`** (حدود خط ۲۳۳): دامنه‌های مورد اعتماد برای CSRF (شامل فرانت‌اند و آدرس بک‌اند).
4. **`SITE_URL`** (حدود خط ۲۷۵): آدرس عمومی سایت/بک‌اند.

### ج) تنظیمات توسعه: `AbrEnergy/config/settings/dev.py`
- **`ALLOWED_HOSTS`** (خط ۵): اگر سرور را با تنظیمات `dev` اجرا می‌کنید، دامنه بک‌اند باید در این لیست باشد.

---

## ۳. فایل‌های تغییر یافته در فرانت‌اند (`abr-energy-frontend`)

### الف) متغیرهای محیطی: `abr-energy-frontend/.env.example` (و `.env.production` / `.env.local` در سرور)
- `NEXT_PUBLIC_API_URL`: آدرس کامل API بک‌اند (مثال: `https://api.your-domain.com/api/v1`)
- `NEXT_PUBLIC_SITE_URL`: آدرس کامل فرانت‌اند (مثال: `https://your-domain.com`)

> **مهم:** متغیرهای `NEXT_PUBLIC_*` در زمان **Build** (`npm run build`) درون باندل جاوااسکریپت قرار می‌گیرند. بنابراین بعد از تغییر آن‌ها حتماً فرانت‌اند را دوباره Build کنید.

### ب) تنظیمات تصاویر Next.js: `abr-energy-frontend/next.config.ts`
- آرایه `patterns` در تابع `mediaRemotePatterns()` (حدود خط ۸):
  - hostname بک‌اند برای لود تصاویر از مسیر `/media/**` با پروتکل `https` و بدون `port` تعریف شده است.
  - توجه: اگر `NEXT_PUBLIC_API_URL` در زمان بیلد تنظیم شده باشد، `next.config.ts` به‌صورت خودکار hostname آن را هم به `remotePatterns` اضافه می‌کند، اما مقدار پیش‌فرض آرایه نیز برای اطمینان به‌روزرسانی شده است.

### ج) کلاینت Axios: `abr-energy-frontend/src/api/axios.ts`
- **`API_URL`** (خط ۳): مقدار fallback برای آدرس پایه API در صورت نبود `NEXT_PUBLIC_API_URL`.

### د) لی‌اوت اصلی: `abr-energy-frontend/src/app/layout.tsx`
- تابع **`siteUrl()`** (خط ۵): مقدار fallback برای `metadataBase` جهت ساخت لینک‌های OpenGraph و متادیتا.

### هـ) ابزارهای آدرس‌دهی مدیا و سئو: `abr-energy-frontend/src/lib/media-url.ts`
- **`apiOrigin()`** (خط ۱۱): مقدار fallback در دو بخش (`NEXT_PUBLIC_API_URL` و بلوک `catch`) برای تبدیل مسیرهای نسبی `/media/...` به آدرس کامل.
- **`siteUrl()`** (خط ۳۵): مقدار fallback برای ساخت `sitemap`، `robots` و لینک‌های `canonical`.
- **`apiBaseUrl()`** (خط ۴۱): مقدار fallback برای آدرس پایه API.

---

## ۴. چک‌لیست سریع هنگام قرار دادن دامنه اصلی سایت

برای انتقال به دامنه اصلی (مثلاً `https://your-domain.com` و `https://api.your-domain.com`):

1. **در بک‌اند (`AbrEnergy/.env`):**
   - `DJANGO_SETTINGS_MODULE=config.settings.production`
   - `DEBUG=False`
   - `SECRET_KEY=<یک کلید تصادفی و امن>`
   - `SITE_URL=https://api.your-domain.com`
   - `ALLOWED_HOSTS=api.your-domain.com`
   - `CORS_ALLOWED_ORIGINS=https://your-domain.com,https://www.your-domain.com`
   - `CSRF_TRUSTED_ORIGINS=https://your-domain.com,https://www.your-domain.com,https://api.your-domain.com`
   - در صورت استفاده از دامنه اصلی به‌عنوان پیش‌فرض کد، مقادیر داخل `config/settings/base.py` و `config/settings/dev.py` را هم مطابق بخش ۲ به‌روزرسانی کنید.

2. **در فرانت‌اند (`abr-energy-frontend/.env.production`):**
   - `NEXT_PUBLIC_API_URL=https://api.your-domain.com/api/v1`
   - `NEXT_PUBLIC_SITE_URL=https://your-domain.com`
   - در صورت نیاز به تغییر مقادیر پیش‌فرض (fallback) در کد، فایل‌های `next.config.ts`، `src/api/axios.ts`، `src/app/layout.tsx` و `src/lib/media-url.ts` را به‌روزرسانی کنید.
   - دستور `npm run build` را مجدداً اجرا کنید تا متغیرهای جدید `NEXT_PUBLIC_*` اعمال شوند.
