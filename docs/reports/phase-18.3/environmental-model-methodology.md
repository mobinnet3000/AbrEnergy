# روش‌شناسی مدل زیست‌محیطی و معماری داده — فاز ۱۸.۳

## ۱. مدل داده نسخه‌دار (`EnvironmentalFactor`)
مدل `EnvironmentalFactor` در `AbrEnergy/apps/calculator/models.py` پیاده‌سازی و با مایگریشن `0009` ایجاد شد.
فیلدهای اصلی:
- `version`, `is_active`, `status` (`VERIFIED` | `PROVISIONAL` | `UNAVAILABLE`), `is_verified`, `approved_by`
- `reference_tree_species` (پیش‌فرض `Quercus brantii Lindl.`), `reference_tree_age_years` (پیش‌فرض `15`)
- `annual_biomass_increment_kg`, `carbon_fraction`, `annual_co2_absorption_kg`
- `co2_emission_factor_kg_per_kwh`
- `source_title`, `authors`, `publication_year`, `journal`, `doi`, `methodology`, `geographical_scope`, `age_range`, `growth_form`, `uncertainty` (JSON), `valid_from`

## ۲. منطق محاسبه (`AbrEnergy/apps/calculator/environmental.py`)
1. فقط رکوردی وارد محاسبه می‌شود که هم‌زمان `is_active=True`, `is_verified=True`, `status="VERIFIED"` باشد.
2. در وضعیت `UNAVAILABLE` یا `PROVISIONAL`:
   - خروجی `available: False` و مقادیر عددی `None` برگردانده می‌شوند.
   - فراداده‌های علمی (`reference_tree_species`, `reference_tree_age_years`, `source_title`, `doi`, `reason`) برای نمایش شفاف در UI ارسال می‌شوند.
3. در وضعیت `VERIFIED`:
   - `annual_usable_kwh = daily_consumption_kwh * 365` (بر پایه برق مصرفی جایگزین‌شده، نه ظرفیت اسمی پنل)
   - `annual_co2_avoided_kg = annual_usable_kwh * co2_emission_factor_kg_per_kwh`
   - `annual_co2_absorption_kg = annual_biomass_increment_kg * carbon_fraction * (44 / 12)` (در صورت نبود مقدار مستقیم)
   - `tree_equivalent_annual = annual_co2_avoided_kg / annual_co2_absorption_kg`

## ۳. کنترل دسترسی مدیریت ضریب
- پنل ادمین Django (`EnvironmentalFactorAdmin`) و Endpointهای `/api/v1/calculator/admin/environmental-factors/` با سطح دسترسی `IsAuthenticated, IsCalculatorAdmin` محافظت شده‌اند.
