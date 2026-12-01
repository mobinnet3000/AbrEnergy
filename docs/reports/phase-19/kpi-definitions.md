# Phase 19 — KPI Definition Matrix

All KPIs respect the active filter set (`start_date`, `end_date`, `province_id`, `city_id`, `zone_id`, `category_id`, `appliance_id`, `panel_model`, `system_type`, `battery_type`, `status`).

| # | KPI Key | Persian Label | Unit | Mathematical Definition & Data Source | Null / Zero Handling | Previous Period Delta |
| :-: | :--- | :--- | :--- | :--- | :--- | :--- |
| 1 | `total_calculations` | تعداد کل محاسبات | عدد | `COUNT(CalculationHistory)` matching filters | Returns `0` if empty | Shown when `start_date` & `end_date` are set and `prev > 0` |
| 2 | `successful_calculations` | محاسبات موفق | عدد | `COUNT(CalculationHistory)` (all persisted records are completed calculations) | Returns `0` if empty | Same as above |
| 3 | `failed_calculations` | محاسبات ناموفق | — | **UNAVAILABLE** — Failed attempts are not persisted in DB | `status: "UNAVAILABLE"`, `value: null` | Not shown |
| 4 | `completion_rate` | نرخ تکمیل محاسبه | % | **UNAVAILABLE** — Denominator (failed/started attempts) not tracked | `status: "UNAVAILABLE"`, `value: null` | Not shown |
| 5 | `registered_calculator_users` | کاربران ثبت‌نام‌شده مرتبط با ماشین‌حساب | نفر | `COUNT(DISTINCT CalculationHistory.user_id)` where `user_id IS NOT NULL` | Returns `0` if none | Shown when `prev > 0` |
| 6 | `active_calculator_users` | کاربران فعال در بازه انتخابی | نفر | `COUNT(DISTINCT CalculationHistory.user_id)` in filtered range (`anonymous_sessions_count` reported separately) | Returns `0` if none | Shown when `prev > 0` |
| 7 | `avg_daily_consumption_wh` | میانگین مصرف روزانه محاسبه‌شده | Wh/day | `AVG(CalculationHistory.daily_consumption * 1000)` where `daily_consumption > 0` | `null` if no valid records | Shown when `prev > 0` |
| 8 | `avg_pv_capacity_kw` | میانگین ظرفیت پیشنهادی PV | kW | `AVG(CalculationHistory.panel_capacity)` where `panel_capacity > 0` | `null` if no valid records | Shown when `prev > 0` |
| 9 | `avg_panel_count` | میانگین تعداد پنل پیشنهادی | عدد | `AVG(CalculationHistory.panel_count)` where `panel_count > 0` | `null` if no valid records | Shown when `prev > 0` |
| 10 | `avg_battery_capacity_ah` | میانگین ظرفیت باتری پیشنهادی | Ah | `AVG(CalculationHistory.battery_capacity)` where `battery_capacity > 0` | `null` if no valid records | Shown when `prev > 0` |
| 11 | `energy_cards_created` | تعداد Energy Cardهای ایجادشده | عدد | `COUNT(EnergyCard)` in filtered range (with city/user/date filters applied) | Returns `0` if none | Shown when `prev > 0` |
| 12 | `energy_cards_public` | تعداد کارت‌های منتشرشده عمومی | عدد | `COUNT(EnergyCard)` where `is_public=True` | Returns `0` if none | Shown when `prev > 0` |
