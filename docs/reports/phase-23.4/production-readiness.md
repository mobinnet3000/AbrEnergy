# گزارش آمادگی Production و متغیرهای محیطی — Phase 23.4

## ۱. ممیزی متغیرهای محیطی Backend (`config/settings/base.py` و `production.py`)
*(هیچ مقدار Secret واقعی در این سند چاپ نشده است.)*

| متغیر | کاربرد | اجباری در Production | مقدار پیش‌فرض کد | ریسک تنظیم اشتباه |
|---|---|:---:|---|---|
| `SECRET_KEY` | امضای رمزنگاری Django و JWT | **بله** | `DEFAULT_INSECURE_SECRET` | تابع `assert_production_secret` در `production.py` در صورت استفاده از مقدار ناامن جلوی اجرا را می‌گیرد |
| `DEBUG` | حالت دیباگ | خیر (`False` اجباری) | `False` (در `production.py` ثابت `False`) | افشای Stack Trace در صورت فعال‌شدن |
| `ALLOWED_HOSTS` | میزبان‌های مجاز HTTP | **بله** | `localhost,127.0.0.1` | خطای 400 Bad Request روی دامنه واقعی |
| `DB_ENGINE`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`, `DB_HOST`, `DB_PORT` | اتصال PostgreSQL | **بله** | `postgresql` / `postgres` | عدم اتصال یا رمز ضعیف پیش‌فرض |
| `CORS_ALLOWED_ORIGINS` | دامنه‌های مجاز Frontend | **بله** | (محیط توسعه) | مسدودشدن درخواست‌های مرورگر |
| `CSRF_TRUSTED_ORIGINS` | دامنه‌های معتبر CSRF | **بله** | (محیط توسعه) | خطای 403 CSRF روی `POST/PATCH/DELETE` |
| `CSRF_COOKIE_DOMAIN`, `SESSION_COOKIE_DOMAIN`, `AUTH_COOKIE_DOMAIN` | دامنه اشتراک کوکی | بسته به زیر‌دامنه | `None` | عدم ارسال کوکی بین زیردامنه‌ها |
| `JWT_ACCESS_TOKEN_LIFETIME_MINUTES`, `JWT_REFRESH_TOKEN_LIFETIME_DAYS` | عمر توکن JWT | اختیاری | `15` دقیقه / `7` روز | نشست بیش‌ازحد طولانی یا کوتاه |
| `REDIS_URL`, `CELERY_BROKER_URL`, `CELERY_RESULT_BACKEND` | کش مشترک و صف Celery | **بله** | `redis://localhost:6379/0..2` | ناهماهنگی Throttling بین ورکرهای Gunicorn |
| `SITE_URL`, `SITE_NAME` | نشانی پایه و نام سایت | **بله** | `http://localhost:8000` | لینک‌های اشتباه در متادیتا/ایمیل |
| `SENTRY_DSN`, `SENTRY_TRACES_SAMPLE_RATE`, `SENTRY_ENVIRONMENT` | پایش خطا | اختیاری | `""` / `0.1` / `production` | عدم ثبت خطاهای Runtime |

## ۲. متغیرهای محیطی Frontend (`abr-energy-frontend`)
- `NEXT_PUBLIC_API_URL`: نشانی API بک‌اند (پیش‌فرض محلی: `http://localhost:8000/api/v1`)
- `NEXT_PUBLIC_SITE_URL`: نشانی عمومی سایت (پیش‌فرض محلی: `http://localhost:3000`)
- `NEXT_PUBLIC_HOMEPAGE_PREVIEW`: پیش‌نمایش استودیو (فقط `1` در صورت نیاز غیرتولیدی)

## ۳. Static و Media و تصویر Portfolio
- تصویر شخصی سازنده از مسیر محلی ویندوزی به `abr-energy-frontend/public/images/creator/ilia-jamali.jfif` منتقل شده و هیچ مسیر مطلق ویندوزی در کد Production باقی نمانده است.
- مسیرهای Static/Media در `docker-compose.prod.yml` به حجم‌های `static_volume` و `media_volume` زیر سرویس `nginx` متصل هستند.
