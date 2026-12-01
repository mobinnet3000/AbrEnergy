# AbarEnergy — Calculation Specification & Architecture (Phase 16)

پروژه: **AbarEnergy**  
دامنه سند: **مشخصات فنی، قراردادهای داده، معماری API و ساختار پایگاه داده سیستم پیشنهاددهنده خورشیدی**

---

## ۱. معماری سیستم و تفکیک مسئولیت‌ها

1. **مرجعیت محاسبات در سمت سرور (Backend Authority):**  
   تمامی محاسبات مهندسی خورشیدی، باتری و تعداد پنل‌ها در لایه سرویس جنگو (`apps.calculator.services`) با دقت بالای اعشاری (`Decimal`) پردازش می‌شوند. کلاینت تحت هیچ شرایطی منطق مهندسی مجزایی برای تولید اعداد نهایی ندارد و صرفاً نتایج سرور را به تصویر می‌کشد.

2. **مدل‌سازی پنل‌های خورشیدی (`SolarPanel`):**  
   مدل جدید `SolarPanel` در ماژول `calculator` ایجاد شده و با ساختار محصولات (`Product`) نیز امکان اتصال دارد. مشخصات نامی پنل شامل توان (`rated_power_w > 0`)، راندمان، نام تجاری و وضعیت پیش‌فرض سیستم در این مدل نگهداری می‌شود.

3. **جلوگیری از ارسال درخواست‌های هرز و تضمین عملکرد:**  
   در فرانت‌اند، تغییرات سناریو یا تغییر تجهیزات با رویدادهای مشخص و معتبر سمت سرور فراخوانی شده و اعتبارسنجی ورودی‌ها مانع از ارسال مقادیر منفی، ساعت بیش از ۲۴ ساعت یا تابش صفر می‌شود.

---

## ۲. پایگاه داده و مهاجرت‌ها

### مدل `SolarPanel`

```python
class SolarPanel(TimeStampedModel):
    name = models.CharField(max_length=255, verbose_name="نام مدل پنل")
    model_name = models.CharField(max_length=100, unique=True, verbose_name="کد/مدل نامی")
    brand = models.CharField(max_length=100, default="AbarEnergy", verbose_name="برند")
    rated_power_w = models.DecimalField(
        max_digits=7,
        decimal_places=2,
        validators=[MinValueValidator(Decimal("0.01"))],
        verbose_name="توان نامی (وات)",
    )
    efficiency_pct = models.DecimalField(max_digits=5, decimal_places=2, null=True, blank=True)
    description = models.TextField(blank=True)
    product = models.ForeignKey('products.Product', on_delete=models.SET_NULL, null=True, blank=True)
    is_active = models.BooleanField(default=True)
    is_default = models.BooleanField(default=False)
```

- شماره مهاجرت جنگو: `0006_solarpanel.py`
- متد کمکی: `SolarPanel.get_default_panel()` در صورتی که هیچ پنلی علامت پیش‌فرض نداشته باشد، به صورت خودکار پنل مرجع پیش‌فرض ۶۲۰ وات با مشخصات `AE-620M` برند `AbarEnergy` را برمی‌گرداند تا سیستم هرگز با خطای فقدان مرجع مواجه نشود.

---

## ۳. قراردادهای API (Data Contracts)

### ۳.۱. اندپوینت عمومی محاسبه خورشیدی: `POST /api/v1/calculator/calculate/`

#### بدنه درخواست (`Request Payload`):
```json
{
  "appliances": [
    {
      "name": "یخچال و فریزر",
      "power_w": 150,
      "quantity": 1,
      "usage_hours": 24
    },
    {
      "name": "روشنایی LED",
      "power_w": 15,
      "quantity": 8,
      "usage_hours": 6
    }
  ],
  "psh": 5.0,
  "autonomy_days": 1.0,
  "battery_type": "lithium",
  "city": "تهران",
  "panel_id": "optional-uuid-or-empty",
  "save_history": false
}
```

#### پاسخ سرور (`Response Body`):
```json
{
  "energy": {
    "total_energy_wh": 4320.0,
    "total_energy_kwh": 4.32,
    "unit": "Wh/day",
    "appliances": [...]
  },
  "solar": {
    "formula": "P = E / (PSH * 0.76)",
    "coefficient": 0.76,
    "psh": 5.0,
    "required_panel_power_w": 1136.84,
    "required_panel_power_kw": 1.14,
    "breakdown": "4,320.00 / (5.00 * 0.76) = 1,136.84 W",
    "panel_count": 2,
    "panel_rated_power_w": 620.0,
    "panel_model_name": "AE-620M",
    "panel_name": "پنل خورشیدی ۶۲۰ وات مونوکریستال AbarEnergy",
    "panel_brand": "AbarEnergy",
    "actual_array_capacity_w": 1240.0,
    "actual_array_capacity_kw": 1.24,
    "panel_breakdown": "ceil(1,136.84 W / 620.00 W) = 2 panels"
  },
  "battery": {
    "formula": "B = (1.25 * E * D) / V",
    "coefficient": 1.25,
    "battery_type": "lithium",
    "nominal_voltage_v": 48,
    "autonomy_days": 1.0,
    "battery_capacity_ah": 112.5,
    "battery_energy_wh": 5400.0,
    "battery_energy_kwh": 5.4,
    "breakdown": "(1.25 * 4,320.00 * 1.00) / 48 = 112.50 Ah"
  },
  "assumptions": [
    "مبنای ولتاژ باتری لیتیومی برابر 48 ولت در نظر گرفته شده است.",
    "ضریب تلفات سیستم 0.76 بر مبنای شرایط استاندارد عملکردی منظور گردیده است.",
    "ضریب ایمنی و خودمختاری باتری 1.25 اعمال شده است."
  ],
  "history_id": null
}
```

### ۳.۲. اندپوینت‌های مدیریت پنل‌ها در پنل ادمین
- `GET /api/v1/calculator/admin/panels/`: فهرست پنل‌های خورشیدی همراه با فیلتر فعال/پیش‌فرض و جستجو.
- `POST /api/v1/calculator/admin/panels/`: ثبت پنل جدید همراه با اعتبارسنجی توان نامی مثبت.
- `GET/PUT/PATCH/DELETE /api/v1/calculator/admin/panels/<id>/`: دریافت، ویرایش و حذف پنل.
- `POST /api/v1/calculator/admin/panels/<id>/toggle-active/`: تغییر وضعیت فعال/غیرفعال پنل.
- `POST /api/v1/calculator/admin/panels/<id>/set-default/`: تعیین پنل به عنوان پنل پیش‌فرض و غیرفعال‌سازی پیش‌فرض قبلی به صورت تراکنش اتمیک (`atomic`).

### ۳.۳. اندپوینت تولید و دریافت گزارش PDF رسمی: `POST /api/v1/calculator/pdf/`
گزارش رسمی با هویت سازمانی AbarEnergy، درج مشخصات دقیق شهر، PSH، جدول مصرف‌کننده‌ها، توان آرایه، مدل و تعداد پنل ۶۲۰ وات، ظرفیت بانک باتری، جدول گام‌های محاسباتی و تاریخ تولید گزارش در قالب فایل باکیفیت و راست‌چین فارسی صادر می‌شود.
