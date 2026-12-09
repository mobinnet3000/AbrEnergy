# گزارش یکپارچگی داده‌ها و فرمول‌های مهندسی (Engineering Data Integrity) — Phase 27

**تاریخ:** 2026-12-09 | **شاخه:** `master` | **Commit:** `9a67c67`

---

## ۱. تایید فرمول‌های مهندسی مصوب (بدون تغییر)

بررسی مستقیم کد در [services.py](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/AbrEnergy/apps/calculator/services.py) تایید کرد که تمام ضرایب، فرمول‌ها و منطق گردکردن بدون تغییر حفظ شده‌اند:

| بخش | فرمول / مقدار تاییدشده در کد | مرجع دقیق در کد |
|---|---|---|
| مصرف کل روزانه | `Energy (Wh/day) = Power (W) × Quantity × Usage Hours` | `services.py` خطوط `66-95` (`calculate_appliance_energy`) |
| توان آرایه خورشیدی (`P`) | `P = E / (PSH × 0.76)` (`SOLAR_PERFORMANCE_COEFFICIENT = Decimal("0.76")`) | `services.py` خطوط `40` و `243-244` |
| تعداد پنل و ظرفیت واقعی | `panel_count = ceil(P / panel_w)` و `actual_array = panel_count × panel_w` | `services.py` خطوط `191-192` (`calculate_panel_sizing`) |
| ظرفیت باتری (`B`) | `B = (1.25 × E × D) / V` (`BATTERY_SAFETY_COEFFICIENT = Decimal("1.25")`) | `services.py` خطوط `41` و `313-314` |
| ولتاژ اسمی باتری (`V`) | لیتیوم (`lithium`): `48 V` / اسید-سرب (`lead_acid`): `12 V` | `services.py` خطوط `46-49` (`BATTERY_NOMINAL_VOLTAGES`) |

---

## ۲. تایید مرزهای PSH، رنگ‌های مصوب و بومی‌سازی عربی

بررسی [psh_zones.py](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/AbrEnergy/apps/calculator/psh_zones.py) و [psh-zones.ts](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/abr-energy-frontend/src/lib/psh-zones.ts) مطابقت کامل Backend و Frontend را در مرزهای دقیق `5.5`، `6.0` و `6.5` تایید کرد:

| کد زون | نام فارسی | نام انگلیسی و عربی | شرط دقیق مرز (`classify_psh_zone` / `classifyPshZone`) | رنگ مصوب |
|---|---|---|---|---|
| `zone_1` | پرتو | `Ray` | `PSH < 5.5` (مثال: `5.49` → `zone_1`) | `#2EC4B6` |
| `zone_2` | شعله | `Flare` | `5.5 <= PSH < 6.0` (مثال: `5.50` → `zone_2`، `5.99` → `zone_2`) | `#3AB6FF` |
| `zone_3` | تابان | `Taban` | `6.0 <= PSH <= 6.5` (مثال: `6.00` → `zone_3`، `6.50` → `zone_3`) | `#FF006E` |
| `zone_4` | خورشیدی | `Khorshidi` | `PSH > 6.5` (مثال: `6.51` → `zone_4`) | `#FB5607` |

- نام‌های لاتین رسمی زون‌ها در زبان عربی (`name_ar` / `nameAr`) حفظ شده‌اند.
- داده‌های محیط‌زیستی (بلوط زاگرس) در [environmental.py](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/AbrEnergy/apps/calculator/environmental.py) بدون داده تاییدشده `VERIFIED` همچنان `available: False` و `status: UNAVAILABLE` برمی‌گرداند.
- تمام تست‌های `test_engineering_calculator.py` و `test_phase20_psh_zones_and_cities.py` و `phase-20-psh-zones-and-cities.test.tsx` با موفقیت پاس شدند.
