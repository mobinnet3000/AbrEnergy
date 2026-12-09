# راهنمای نگهداری و مشارکت در توسعه (Maintenance & Contribution)

## ۱. نگهداری روتین سامانه
- **پاک‌سازی داده‌های منقضی:** بررسی و اجرای دوره‌ای `python manage.py cleanup_expired_data --apply` بر اساس سیاست نگهداری `DATA_RETENTION_POLICY` (پاک‌سازی توکن‌های باطل‌شده کارت انرژی، شماره‌های تاییدنشده و سشن‌های مهمان منقضی).
- **هم‌گام‌سازی شهرها و زون‌ها:** پس از هر بروزرسانی فایل اکسل شهرها یا تغییر دستی شهرها، اجرای `python manage.py sync_iran_city_zones` برای اطمینان از تطابق زون‌های PSH.
- **بایگانی بکاپ دیتابیس:** اطمینان از سلامت و تست بازیابی دوره‌ای بکاپ‌های PostgreSQL پیش از هر ارتقا.

---

## ۲. قواعد تغییر کد (برای توسعه‌دهندگان)
1. **عدم تغییر فرمول‌های تاییدشده بدون مصوبه مهندسی:** فرمول‌های `services.py` (`B = 1.25 × E × D / V`، `P = E / (PSH × 0.76)`، ولتاژهای `48 V` / `12 V`) و آستانه‌های ۴ زون PSH در `psh_zones.py` خط قرمز مهندسی هستند.
2. **حفظ ایزوله‌سازی RBAC و مالکیت:** هر اندپوینت جدید باید `permission_classes` صریح داشته باشد و آزمون‌های `pytest` مربوط به `401`/`403` و مالکیت را پاس کند.
3. **بروزرسانی مستندات هم‌زمان با تغییر کد:** هر تغییر در مسیرهای `/api/v1/`، مدل‌ها، متغیرهای محیطی یا مسیرهای App Router باید در `docs/reference/` و راهنماهای مربوطه منعکس شود.

---

## ۳. چک‌لیست پیش از تحویل تغییرات (PR / Release Check)
- `python manage.py check` و `python manage.py makemigrations --check --dry-run` بدون خطا.
- `python -m pytest -q` بدون شکست.
- `npx tsc --noEmit`، `npm run lint`، `npm test` و `npm run build` در `abr-energy-frontend/` بدون خطا.

---

## مستندات مرتبط
- [مرجع قواعد تجاری و مهندسی](../reference/business-rules-reference-fa.md)
- [مرجع محدودیت‌های شناخته‌شده و موارد معوق](../reference/known-limitations-and-deferred-items-fa.md)
