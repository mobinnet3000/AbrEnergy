# مرجع متغیرهای محیطی (Environment Variables Reference)

مبنای استخراج: `AbrEnergy/config/settings/{base,production,test}.py`, `apps/calculator/pdf_service.py`, و `abr-energy-frontend/src/**`.
*تذکر امنیتی: مقادیر واقعی فایل `.env` هرگز در مستندات درج نمی‌شوند.*

---

## ۱. متغیرهای Backend (`AbrEnergy/`)
| نام متغیر | فایل خواننده | مقدار پیش‌فرض | الزامی در Production | توضیح |
|---|---|---|---|---|
| `SECRET_KEY` | `base.py`, `production.py` | `"insecure-dev-key-change-in-production"` | **بله** (`ImproperlyConfigured` در نبود مقدار امن) | کلید امضای Django و JWT |
| `DEBUG` | `base.py` | `False` | خیر (باید `False` باشد) | حالت دیباگ |
| `ALLOWED_HOSTS` | `base.py` | `"localhost,127.0.0.1"` | **بله** | میزبان‌های مجاز (CSV) |
| `DB_ENGINE` | `base.py` | `"postgresql"` | خیر | `"postgresql"` یا `"sqlite"` |
| `DB_NAME` | `base.py` | `"abrenv_db"` (یا `db.sqlite3`) | **بله** | نام پایگاه داده |
| `DB_USER` | `base.py`, `test.py` | `"postgres"` | **بله** | نام کاربری دیتابیس |
| `DB_PASSWORD` | `base.py`, `test.py` | `"postgres"` | **بله** | گذرواژه دیتابیس |
| `DB_HOST` | `base.py`, `test.py` | `"localhost"` | **بله** | میزبان دیتابیس |
| `DB_PORT` | `base.py`, `test.py` | `"5432"` | خیر | پورت دیتابیس |
| `TEST_DB_NAME` | `test.py` | `"abrenv_test"` | خیر (فقط تست) | نام دیتابیس تست |
| `NUM_PROXIES` | `base.py` | `1` | وابسته به زیرساخت | تعداد لایه‌های پروکسی برای Throttling |
| `JWT_ACCESS_TOKEN_LIFETIME_MINUTES` | `base.py` | `15` | خیر | عمر توکن دسترسی (دقیقه) |
| `JWT_REFRESH_TOKEN_LIFETIME_DAYS` | `base.py` | `7` | خیر | عمر توکن تمدید (روز) |
| `CORS_ALLOWED_ORIGINS` | `base.py` | `"http://localhost:3000,http://localhost:3001"` | **بله** | مبداهای مجاز CORS (CSV) |
| `CSRF_TRUSTED_ORIGINS` | `base.py` | `"http://localhost:3000,http://localhost:3001"` | **بله** | مبداهای مورد اعتماد CSRF (CSV) |
| `CSRF_COOKIE_DOMAIN` | `base.py` | `None` | وابسته به دامنه | دامنه کوکی CSRF |
| `SESSION_COOKIE_DOMAIN` | `base.py` | `None` | وابسته به دامنه | دامنه کوکی سشن |
| `AUTH_COOKIE_DOMAIN` | `base.py` | `None` | وابسته به دامنه | دامنه کوکی JWT |
| `ANON_SESSION_TTL_DAYS` | `base.py` | `30` | خیر | عمر سشن مهمان ماشین‌حساب (روز) |
| `REDIS_URL` | `base.py`, `production.py` | `"redis://localhost:6379/0"` | **بله** (کش Production) | آدرس Redis |
| `CELERY_BROKER_URL` | `base.py` | `"redis://localhost:6379/1"` | **بله** (برای Celery) | آدرس Broker صف وظایف |
| `CELERY_RESULT_BACKEND` | `base.py` | `"redis://localhost:6379/2"` | خیر | ذخیره نتایج Celery |
| `SITE_URL` | `base.py` | `"http://localhost:8000"` | **بله** | نشانی پایه Backend |
| `SITE_NAME` | `base.py` | `"AbarEnergy"` | خیر | نام سامانه |
| `SENTRY_DSN` | `production.py` | `""` | خیر | آدرس اتصال Sentry |
| `SENTRY_TRACES_SAMPLE_RATE` | `production.py` | `0.1` | خیر | نرخ نمونه‌برداری Trace |
| `SENTRY_ENVIRONMENT` | `production.py` | `"production"` | خیر | نام محیط در Sentry |
| `ABAR_PDF_FONT_PATH` | `pdf_service.py` | — | خیر | مسیر دستی فونت Regular PDF |
| `ABAR_PDF_FONT_BOLD_PATH` | `pdf_service.py` | — | خیر | مسیر دستی فونت Bold PDF |

---

## ۲. متغیرهای Frontend (`abr-energy-frontend/`)
| نام متغیر | محل استفاده | پیش‌فرض | توضیح |
|---|---|---|---|
| `NEXT_PUBLIC_API_URL` | `axios.ts`, `media-url.ts`, `next.config.ts` | `"http://localhost:8000/api/v1"` | نشانی پایه API بک‌اند |
| `NEXT_PUBLIC_SITE_URL` | `app/layout.tsx`, `media-url.ts` | `"http://localhost:3000"` | نشانی عمومی سایت فرانت‌اند |
| `NEXT_PUBLIC_HOMEPAGE_PREVIEW` | `lib/homepage-preview.ts` | — | با مقدار `'1'` فقط در غیر-Production داده آزمایشی فعال می‌کند |
| `NEXT_DIST_DIR` | `next.config.ts` | — | پوشه خروجی سفارشی بیلد Next.js |
| `PLAYWRIGHT_PORT` / `PLAYWRIGHT_BASE_URL` | `playwright.config.ts` | `3000` / `http://localhost:3000` | پورت و نشانی تست‌های E2E |
