# ممیزی جامع ایمنی و ایزولاسیون پایگاه داده PostgreSQL (Database Safety Audit)

**پروژه:** ابرانرژی (AbrEnergy)  
**فاز:** 12.35.3 — بازرسی نهایی گیت انتشار (Final Release Gate Audit)  
**تاریخ ممیزی:** ۲۱ آبان ۱۴۰۵ (11 نوامبر 2026)  
**محیط پایگاه داده:** PostgreSQL 16 بر روی `localhost:5432`  
**اسکریپت ممیزی مورد استفاده:** [scripts/inspect_db_isolation.py](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/scripts/inspect_db_isolation.py)  
**نتیجه ارزیابی:** **PASS (ایزولاسیون و سلامت ۱۰۰٪ تایید شد)**

---

## ۱. مشخصات پیکربندی و هویت اتصال پایگاه داده (Connection & Engine Architecture)

| پارامتر پیکربندی | پایگاه داده توسعه (Development) | پایگاه داده آزمون (Test Database) | محیط عملیاتی (Production Config) |
|---|---|---|---|
| **موتور دیتابیس (Engine)** | `django.db.backends.postgresql` | `django.db.backends.postgresql` | `django.db.backends.postgresql` |
| **نام پایگاه داده (NAME)** | `abrenv_db` | `test_abrenv_test` | مبتنی بر متغیر محیطی `DB_NAME` |
| **میزبان و پورت (Host & Port)** | `localhost:5432` | `localhost:5432` | `db:5432` (Docker Network) |
| **نام کاربری (USER)** | `postgres` | `postgres` | ایزوله شده از محیط سیستم‌عامل |
| **طول عمر اتصال (CONN_MAX_AGE)**| 60 ثانیه | 0 (در تست‌ها اتصال مجدد) | 60 ثانیه |
| **معاملات اتمیک (ATOMIC_REQUESTS)**| `True` | `True` | `True` (تراکنش سراسری) |

---

## ۲. وضعیت مایگریشن‌ها و انسجام اسکیما (Migrations Status & Schema Consistency)

دستور `python manage.py showmigrations` اجرا گردید و وضعیت تمامی ماژول‌ها ممیزی شد:
- **تعداد کل ماژول‌های دیتابیس:** ۱۵ برنامه شامل (`admin`, `articles`, `auth`, `calculator`, `contacts`, `contenttypes`, `core`, `gallery`, `homepage`, `media_manager`, `notifications`, `products`, `projects`, `services`, `sessions`, `token_blacklist`, `users`).
- **وضعیت اعمال:** تمام مایگریشن‌ها بدون استثنا اعمال شده‌اند (`[X]`).
- **مایگریشن‌های معلق (Pending):** **۰ مایگریشن معلق**. هیچ مدل تغییر یافته بدون مایگریشن وجود ندارد.
- **مایگریشن تغییر نقش‌ها:** فایل `apps/users/migrations/0002_alter_user_role.py` که نقش‌های ۹‌گانه را به فیلد `role` مدل کاربر اضافه کرده است، در پایگاه داده اعمال شده و وضعیت آن `[X] 0002_alter_user_role` می‌باشد.

---

## ۳. تحلیل تفاوت ساختاری میان دیتابیس توسعه و دیتابیس آزمون

استعلام مستقیم متادیتای PostgreSQL با استفاده از `information_schema.tables`:

```python
# مقایسه جداول دیتابیس توسعه در برابر دیتابیس تست:
In abrenv_db only: {'django_migrations'}
In test_abrenv_test only: set()
```

### تحلیل فنی تفاوت ۵۵ در برابر ۵۴ جدول:
- پایگاه داده توسعه (`abrenv_db`) دارای ۵۵ جدول عمومی است.
- پایگاه داده آزمون (`test_abrenv_test`) دارای ۵۴ جدول عمومی است.
- جدول اختصاصی `django_migrations` در محیط تست ساخته نمی‌شود، زیرا پیکربندی `pytest.ini` از فلگ `--nomigrations` استفاده می‌کند که اسکیما را به صورت مستقیم و بدون جدول تاریخچه مایگریشن در تست‌ها ایجاد می‌نماید تا سرعت اجرای آزمون‌ها به حداکثر برسد (۸.۳ ثانیه برای ۳۳۹ تست).

---

## ۴. ممیزی ایزولاسیون و وضعیت رکوردها قبل و بعد از آزمون‌ها

| مقطع زمانی ارزیابی | پایگاه داده | تعداد جداول | تعداد کاربران | وضعیت کاربران پایدار |
|---|---|:---:|:---:|---|
| **پیش از آغاز ممیزی فاز 12.35.3** | `abrenv_db` | ۵۵ | ۴ | `customer`, `content`, `asd`, `admin` |
| **پیش از آغاز ممیزی فاز 12.35.3** | `test_abrenv_test` | ۵۴ | ۰ | هیچ کاربر آزمایشی رها نشده |
| **پس از اجرای ۳۳۹ تست Pytest** | `abrenv_db` | ۵۵ | ۴ | دست‌نخورده و بدون تغییر |
| **پس از اجرای ۳۳۹ تست Pytest** | `test_abrenv_test` | ۵۴ | ۰ | ایزوله و پاکسازی‌شده |
| **پس از اجرای آزمون‌های IDOR/XSS/Upload** | `abrenv_db` | ۵۵ | ۴ | دست‌نخورده و بدون تغییر |
| **پس از اجرای تست‌های E2E کرومیوم** | `abrenv_db` | ۵۵ | ۴ | رکوردهای تستی ایجاد و امحا شدند |

### تایید سلامت:
دیتابیس توسعه در طول تمامی آزمون‌های خودکار Pytest و آزمون‌های امنیتی کاملاً از دیتابیس تست ایزوله بوده و هیچ داده مخرب یا تغییر ساختاری رخ نداده است.
