# وضعیت فعلی ماشین‌حساب خورشیدی و نیازمندی‌های معوق کارفرما (PENDING CLIENT INPUT)

> [!CAUTION]
> **توقف پیاده‌سازی موتور محاسبات (Explicitly Deferred):**
> کارفرما تا این تاریخ کدها، فرمول‌های رسمی مهندسی، ضرایب، جدول‌های تعرفه و قوانین فنی ماشین‌حساب را ارائه نکرده است. مطابق دستورالعمل فاز، **هیچ فرمولی اختراع یا تغییر داده نشده است** و وضعیت فعلی دقیقاً همان‌گونه که در کد منبع وجود دارد مستند می‌شود.

---

## ۱. وضعیت فعلی پیاده‌سازی‌شده (Actual Current State)

- **فایل‌های منبع بررسی‌شده:**
  - بک‌اند: [calculator.py](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/AbrEnergy/apps/calculator/calculator.py)، [models.py](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/AbrEnergy/apps/calculator/models.py)، [views/calculator.py](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/AbrEnergy/apps/calculator/api/v1/views/calculator.py)، [serializers/calculator.py](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/AbrEnergy/apps/calculator/api/v1/serializers/calculator.py)
  - فرانت‌اند: [calculator/page.tsx](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/abr-energy-frontend/src/app/%5Blocale%5D/(public)/calculator/page.tsx)، [dashboard/calculations/page.tsx](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/abr-energy-frontend/src/app/%5Blocale%5D/dashboard/calculations/page.tsx)

### ۱.۱ ورودی‌های فعلی (`CalculatorInputSerializer`)
| فیلد ورودی | نوع و محدودیت فعلی | مقدار پیش‌فرض UI | وضعیت اعتبارسنجی |
|---|---|---|---|
| `daily_consumption` | `Decimal(10, 2)` (> 0) | `30` (kWh/day) | فقط مثبت بودن بررسی می‌شود |
| `city` | `CharField(max_length=100)` | `"Tehran"` | متن آزاد؛ در فرمول فعلی استفاده نمی‌شود |
| `irradiation` | `Decimal(5, 2)` (> 0) | `5` (kWh/m²/day) | به صورت دستی وارد می‌شود؛ بانک اطلاعاتی شهرها ندارد |
| `battery_type` | `lead_acid`, `lithium`, `tubular` | `"lithium"` | نگاشت به DoD موقت (`0.50`, `0.90`, `0.70`) |
| `system_type` | `on_grid`, `off_grid`, `hybrid` | `"off_grid"` | **در محاسبه فعلی نادیده گرفته می‌شود** |

### ۱.۲ خروجی‌های فعلی (`calculate_off_grid` و `CalculationHistory`)
- `panel_capacity` (kW)
- `panel_count` (تعداد پنل؛ محاسبه‌شده بر پایه پنل موقت ۵۵۰ وات)
- `battery_capacity` (Ah؛ محاسبه‌شده با ولتاژ ثابت ۴۸ ولت)
- `inverter_power` (kW؛ با ضریب ایمنی موقت ۱.۲۵)
- `estimated_cost` (IRR؛ با قیمت‌های ثابت آزمایشی هاردکدشده در کد)
- `roi_years` (سال؛ با تعرفه برق ثابت آزمایشی ۸۰۰ ریال/kWh)

---

## ۲. محدودیت‌های شناسایی‌شده در نسخه فعلی

1. **عدم تمایز میان `off_grid`، `on_grid` و `hybrid`:** اندپوینت `POST /api/v1/calculator/off-grid/` همیشه تابع `calculate_off_grid` را فراخوانی می‌کند و برای سیستم‌های متصل به شبکه (`on_grid`) نیز ظرفیت باتری محاسبه و هزینه باتری اضافه می‌کند!
2. **ثابت‌ها و قیمت‌های موقت هاردکدشده:** مقادیر `PANEL_STANDARDC_POWER = 550`، `PANEL_EFFICIENCY = 0.85`، `COST_PER_KW_PANEL = 15,000,000`، `COST_PER_KWH_BATTERY = 5,000,000`، `COST_PER_KW_INVERTER = 8,000,000` و `ELECTRICITY_RATE_IRR = 800` صرفاً مقادیر آزمایشی توسعه هستند و **نباید** مبنای پیشنهاد قیمت واقعی قرار گیرند.
3. **نبود جدول تابش شهرهای ایران:** فیلد `city` در محاسبه اثری ندارد و کاربر مجبور است `irradiation` را دستی وارد کند.
4. **باگ نمایش ارز در داشبورد مشتری:** صفحه `/fa/dashboard/calculations` خروجی `estimated_cost` را با نماد `$` (USD) نمایش می‌دهد در حالی که سرور عدد را به ریال (`IRR`) ذخیره کرده است.
5. **نبود مدیریت خطای غیرمنطقی یا سقف/کف مهندسی:** عدم تعریف حداقل/حداکثر واقعی مصرف، افت دمایی، روزهای ابری (Days of Autonomy)، راندمان شارژر/اینورتر و اتلاف کابل.

---

## ۳. فهرست رسمی اقلام مورد نیاز از کارفرما (**PENDING CLIENT INPUT**)

برای شروع فاز مستقل پیاده‌سازی موتور ماشین‌حساب، کارفرما باید مشخصات زیر را به صورت رسمی تحویل دهد:

| ردیف | عنوان نیازمندی | جزئیات مورد نیاز از کارفرما | وضعیت |
|:---:|---|---|---|
| ۱ | **فرمول‌های رسمی به تفکیک نوع سیستم** | معادلات دقیق مهندسی برای `off_grid`، `on_grid` و `hybrid` (آیا `on_grid` فاقد باتری است؟ منطق محاسبه هیبرید چیست؟) | **PENDING CLIENT INPUT** |
| ۲ | **پارامترهای ورودی رسمی** | فهرست کامل ورودی‌های هر سناریو (مصرف ماهانه/روزانه، قبض برق، تعرفه خانگی/صنعتی/کشاورزی، روزهای پشتیبانی باتری، نوع سقف/سازه، فاز برق تک‌فاز/سه‌فاز) | **PENDING CLIENT INPUT** |
| ۳ | **تعاریف دقیق خروجی‌ها** | خروجی‌های نهایی مورد انتظار برای هر نوع سیستم (توان نیروگاه kWp، تعداد و توان پنل پیشنهادی، ظرفیت باتری kWh/Ah و ولتاژ بانک، توان اینورتر kW/kVA، مساحت مورد نیاز، تولید سالانه kWh، کاهش CO₂، هزینه کل، دوره بازگشت سرمایه) | **PENDING CLIENT INPUT** |
| ۴ | **واحدها و تبدیل واحدها** | واحدهای ورودی و خروجی استاندارد (ریال/تومان/دلار، kWh/Wh، Ah/kWh) و نحوه نمایش چندواحدی | **PENDING CLIENT INPUT** |
| ۵ | **جدول ضرایب و ثابت‌ها** | راندمان پنل (PR)، تلفات سیستم، DoD هر نوع باتری، ضریب ایمنی اینورتر، جدول PSH/تابش واقعی به تفکیک شهرهای ایران | **PENDING CLIENT INPUT** |
| ۶ | **جدول تعرفه‌ها و قیمت‌گذاری تجهیزات** | منبع قیمت‌گذاری (آیا قیمت‌ها از کاتالوگ محصولات ابر انرژی خوانده شوند یا جدول ثابت قابل تنظیم در پنل ادمین؟) و نرخ رسمی خرید تضمینی برق / تعرفه مصرف | **PENDING CLIENT INPUT** |
| ۷ | **قوانین گردکردن (Rounding Rules)** | روش گرد کردن تعداد پنل (همیشه به بالا؟)، ظرفیت باتری، توان اینورتر (تطبیق با رده‌های استاندارد بازار؟) و تعداد ارقام اعشار | **PENDING CLIENT INPUT** |
| ۸ | **شرایط مرزی و اعتبارسنجی** | حداقل و حداکثر مجاز مصرف، تابش، مساحت و ظرفیت؛ پیام‌های خطا و هشدارهای مهندسی در مقادیر غیرعادی | **PENDING CLIENT INPUT** |
| ۹ | **پیشنهاد محصول هوشمند (اختیاری)** | آیا نتیجه محاسبه باید به محصولات/پکیج‌های واقعی در دیتابیس (`Product`) لینک شود؟ | **PENDING CLIENT INPUT** |
| ۱۰ | **موارد آزمون مرجع (Golden Test Cases)** | حداقل ۵ تا ۱۰ مثال کامل عددی با ورودی‌های مشخص و خروجی‌های دقیق محاسبه‌شده توسط تیم مهندسی کارفرما برای تست پذیرش | **PENDING CLIENT INPUT** |
