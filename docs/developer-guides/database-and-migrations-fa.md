# پایگاه داده و مهاجرت‌ها (Database & Migrations)

## ۱. موتور پایگاه داده
- **محیط Production و پیش‌فرض (`config/settings/base.py`):** PostgreSQL (در `docker-compose.prod.yml` تصویر `postgres:16-alpine`).
- **محیط توسعه سبک:** در صورت تنظیم `DB_ENGINE=sqlite` از `db.sqlite3` استفاده می‌شود.
- **محیط تست (`config/settings/test.py`):** از `TEST_DB_NAME` (پیش‌فرض `abrenv_test`) روی PostgreSQL استفاده می‌کند.

---

## ۲. روابط و قیدهای مهم مدل‌ها
فهرست کامل مدل‌ها در [مرجع مدل‌های داده](../reference/data-model-reference-fa.md) آمده است. نکات کلیدی طراحی:
- **کلیدهای اصلی:** تقریباً تمام مدل‌های تجاری از `UUIDField` به‌عنوان کلید اصلی استفاده می‌کنند (به‌جز مدل‌های Singleton `SiteSettings` و `HomepageConfig` با `pk=1`).
- **نبود `models.PROTECT`:** هیچ کلید خارجی از `PROTECT` استفاده نمی‌کند؛ یکپارچگی حذف در کاتالوگ ماشین‌حساب با بررسی `409 Conflict` در Viewها و حفاظت آخرین `super_admin` در `transaction.atomic()` کنترل می‌شود.
- **مدل‌های ترجمه:** `ArticleTranslation`، `CategoryTranslation`، `ServiceTranslation`، `ServiceCategoryTranslation`، `ProjectTranslation`، `ProductTranslation`، `ProductCategoryTranslation` و `GalleryCategoryTranslation` با `unique_together` روی `[parent, language]`.
- **قیدهای پایگاه داده (`CheckConstraint` / `UniqueConstraint`):** `ProductPrice` دارای ۶ `CheckConstraint`، `ProductImage` یکتا بودن `is_cover=True`، و `EnergyCardShareToken` یکتا بودن توکن فعال `is_active=True`.

---

## ۳. گردش‌کار Migration
در محیط توسعه پس از تغییرات مدل‌ها:
```powershell
python manage.py makemigrations --check --dry-run
python manage.py migrate
```
**نکته بسیار مهم (فاز ۲۳.۵):**
- در `AbrEnergy/pytest.ini` گزینه `addopts = --reuse-db --nomigrations -v` فعال است.
- اجرای `migrate` روی پایگاه داده Production یا Staging هنوز روی سرور هدف انجام و تایید نشده است (`NOT VERIFIED`). پیش از هرگونه `migrate` در Production، گرفتن بکاپ تاییدشده الزامی است.
