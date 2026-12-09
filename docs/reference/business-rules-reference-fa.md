# مرجع قواعد تجاری و مهندسی (Business Rules Reference)

مبنای استخراج: `AbrEnergy/apps/calculator/{services,psh_zones,environmental,gamification}.py`, `apps/users/api/v1/views/auth.py`, و `apps/calculator/api/v1/views/catalog.py`.

---

## ۱. فرمول‌های مهندسی ماشین‌حساب خورشیدی (تاییدشده و غیرقابل تغییر)
1. **انرژی روزانه هر دستگاه:** `Energy (Wh/day) = Power (W) × Quantity × Usage Hours (h/day)`
   - محدودیت‌های ورودی: `power_w > 0`، `1 <= quantity <= 1000`، `0 < usage_hours <= 24`.
2. **توان مورد نیاز آرایه خورشیدی (`P`):**
   `P = E / (PSH × 0.76)` (ضریب عملکرد سیستم `0.76`)
3. **تعداد پنل مورد نیاز:**
   `panel_count = ceil(P / panel_w)` (پیش‌فرض کاتالوگ `AE-620M` با `panel_w = 620 W`)
4. **توان واقعی آرایه نصب‌شده:**
   `actual_pv_array = panel_count × panel_w`
5. **ظرفیت باتری (`B` برحسب آمپرساعت `Ah`):**
   `B = 1.25 × E × D / V`
   - برای باتری لیتیوم (`lithium`): `V = 48` ولت
   - برای باتری سرب‌اسید (`lead_acid`): `V = 12` ولت

---

## ۲. آستانه‌ها و نام‌گذاری زون‌های PSH
| کد | نام فارسی | نام انگلیسی و عربی | شرط آستانه | رنگ رسمی |
|---|---|---|---|---|
| `zone_1` | پرتو | `Ray` | `PSH < 5.5` | `#2EC4B6` |
| `zone_2` | شعله | `Flare` | `5.5 <= PSH < 6.0` | `#3AB6FF` |
| `zone_3` | تابان | `Taban` | `6.0 <= PSH <= 6.5` | `#FF006E` |
| `zone_4` | خورشیدی | `Khorshidi` | `PSH > 6.5` | `#FB5607` |

- مقدار معتبر PSH: `0 < PSH <= 12.00`.
- `SolarZone.psh_value` صرفاً نمایشی است؛ محاسبه همواره از `City.psh` استفاده می‌کند.

---

## ۳. ضرایب زیست‌محیطی مستند (`environmental.py`)
- **برآورد مستند صفحه نتایج (`get_documented_environmental_impact`):**
  - ضریب شبکه ایران: `0.65953 kg CO2e/kWh` (سال مرجع `2025`، منبع: Ember / Our World in Data 2026 — میانگین شدت چرخه حیات شبکه، نه حاشیه).
  - معادل درخت شهری: `0.060 metric ton CO2 / tree / year` (`60.0 kg/yr`، منبع: US EPA — شاخص تقریبی بصری، غیراختصاصی برای گونه‌های بومی ایران).
- **شاخص بلوط زاگرس در کارت انرژی (`get_environmental_metrics`):**
  - تا زمانی که رکورد `VERIFIED` در `EnvironmentalFactor` ثبت نشود، وضعیت رسمی `UNAVAILABLE` برگردانده می‌شود (گونه‌ی مرجع: `Quercus brantii Lindl.`، ۱۵ ساله).

---

## ۴. قواعد یکپارچگی، امنیت و بازی‌وارسازی
- **حفاظت آخرین `super_admin`:** حذف، غیرفعال‌سازی یا تغییر نقش آخرین مدیر ارشد فعال مسدود است (`400`).
- **حفاظت تاریخچه کاتالوگ:** حذف `Appliance`, `ApplianceVariant`, `ApplianceCategory`, `SolarPanel` دارای سابقه در `CalculationHistory` مسدود است (`409 Conflict`).
- **سطوح Gamification:** سطح ۱ (`0`), سطح ۲ (`50`), سطح ۳ (`120`), سطح ۴ (`200`) امتیاز با ۸ دستاورد پیش‌فرض Idempotent.
- **ابطال توکن:** تغییر رمز عبور `token_version` را افزایش می‌دهد و تمام نشست‌های قبلی را باطل می‌کند.
