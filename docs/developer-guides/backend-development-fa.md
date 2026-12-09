# راهنمای توسعه Backend (Django & DRF)

## ۱. ساختار کلی پوشه `AbrEnergy/`
- `config/`: تنظیمات (`settings/base.py`, `local.py`, `dev.py`, `production.py`, `test.py`)، مسیریابی اصلی (`urls.py`) و `api_v1.py`.
- `apps/`: ۱۲ اپلیکیشن ماژولار؛ هر اپ معمولاً شامل `models.py`، `translation_models.py` (در اپ‌های چندزبانه)، `api/v1/serializers/`، `api/v1/views/`، `api/v1/urls/` و `tests/` است.
- `requirements/`: `base.txt`، `dev.txt` و `production.txt`.

---

## ۲. اجرای دستورات پایه و بررسی سلامت (محیط محلی Windows)
پس از فعال‌سازی محیط مجازی پایتون در مسیر `AbrEnergy/`:

```powershell
python manage.py check
python manage.py makemigrations --check --dry-run
python manage.py runserver 0.0.0.0:8000
```

### دستورات Seed و داده‌های پایه ماشین‌حساب:
- داده‌های پایه ماشین‌حساب (۴ زون، ۷ دسته‌بندی، ۹ دستگاه + واریانت، ۲ پنل):
  ```powershell
  python manage.py seed_calculator_foundation
  ```
- ورود شهرهای ایران از اکسل (پیش‌فرض `dry-run`، اجرا با `--apply`):
  ```powershell
  python manage.py import_iran_cities --dry-run
  python manage.py import_iran_cities --apply --assign-zones
  ```
- هم‌گام‌سازی زون‌های شهرها:
  ```powershell
  python manage.py sync_iran_city_zones
  python manage.py sync_iran_city_zones --apply
  ```
- داده‌های آزمایشی توسعه (فقط در `DEBUG=True` یا `TESTING=True` کار می‌کند):
  ```powershell
  python manage.py seed_data
  ```
- پاک‌سازی داده‌های منقضی (پیش‌فرض `dry-run`):
  ```powershell
  python manage.py cleanup_expired_data
  ```

---

## ۳. قراردادهای کلیدی کدنویسی Backend
1. **دقت عددی مهندسی:** تمام محاسبات ماشین‌حساب در `apps/calculator/services.py` با `Decimal` و گردکردن `ROUND_HALF_UP` (۲ رقم اعشار) انجام می‌شوند.
2. **پاک‌سازی HTML:** محتوای غنی مقالات، خدمات، پروژه‌ها و محصولات از طریق `apps/core/sanitizer.py` (`clean_html` با `bleach`) پاک‌سازی می‌شود.
3. **مجوزها:** همیشه کلاس‌های Permission را صریحاً در View مشخص کنید؛ کلاس پیش‌فرض سراسری `IsAuthenticated` است.
4. **ممیزی:** تغییرات حساس مانند تغییر نقش کاربر، خروجی اکسل آنالیتیکس و درخواست فراموشی رمز در `ActivityLog` ثبت می‌شوند.
5. **مستندات OpenAPI:** مسیرهای `/api/schema/`، `/api/docs/` و `/api/redoc/` در `config/urls.py` تعریف شده‌اند.

---

## مستندات مرتبط
- [مرجع نقاط پایانی API](../reference/api-endpoints-reference-fa.md)
- [مرجع مدل‌های داده](../reference/data-model-reference-fa.md)
- [مرجع قواعد تجاری و مهندسی](../reference/business-rules-reference-fa.md)
