# گزارش نهایی ممیزی مستقل — فاز ۱۸.۲ (AbarEnergy)
## ممیزی امنیت، حریم خصوصی، داده‌ها و تصمیم‌های مهندسی

---

## ۱. خلاصه مدیریتی (Executive Summary)

این ممیزی مستقل و مبتنی بر شواهد پس از فازهای ۱۸ و ۱۸.۱ روی پروژه **AbarEnergy** انجام شد. در طول ممیزی، هیچ‌گونه تغییری در کد منبع، تنظیمات، مایگریشن‌ها یا دیتابیس اصلی پروژه ایجاد نشد.

### وضعیت کلی پروژه
- **زیرساخت پایه کارت انرژی و توکن عمومی**: ذخیره امن هش توکن (`token_hash` با SHA-256)، چرخه حیات `publish / revoke / regenerate-token`، عدم افشای شماره موبایل در API عمومی و ActivityLog، و جداسازی رضایت‌ها در Backend به درستی پیاده‌سازی و تأیید شدند.
- **تست‌های واحد و یکپارچگی**: مجموعه تست‌های Backend (`472 passed`) و Frontend (`116 files / 834 passed`) و بررسی تایپ TypeScript (`0 errors`) در محیط ایزوله با موفقیت عبور کردند.
- **نقاط ضعف کشف‌شده**: ممیزی **۳ یافته امنیتی/حریم خصوصی با سطح High** (و چند یافته Medium/Low) و **۳ تصمیم مهندسی/محصولی باز با سطح High** را شناسایی کرد که پیش از استقرار نهایی Production یا ورود به فازهای بعدی نیازمند رفع یا تصمیم‌گیری کارفرما هستند.

### وضعیت Git پیش و پس از ممیزی
- شاخه فعال: `master` (۱ کامیت جلوتر از `origin/master` با آخرین کامیت `9aa6d46 calculator phase 14`)
- وضعیت تغییرات محلی: ۳۴ فایل Modified و فایل‌های Untracked مربوط به فازهای ۱۵ تا ۱۸.۱ بدون تغییر حفظ شدند و تمام خروجی‌های این ممیزی صرفاً در `docs/reports/phase-18.2/` ثبت گردیدند.

---

## ۲. جدول جامع یافته‌های ممیزی

| شناسه | عنوان یافته | اهمیت | وضعیت | خلاصه شواهد |
|---|---|---|---|---|
| `SEC-01` | معافیت کامل کاربران احرازشده از `CardActionAnonRateThrottle` و `CardPublicAnonRateThrottle` (ارث‌بری از `AnonRateThrottle`) | **High** | Technical Gap | `AbrEnergy/apps/core/throttles.py:20-46` |
| `SEC-02` | نبود اعتبارسنجی Regex برای `X-Session-ID` در `off_grid_calculate` و `CalculationHistoryView` | **High** | Technical Gap | `AbrEnergy/apps/calculator/api/v1/views/calculator.py:206,230` |
| `SEC-07` | اتکا به `X-Session-ID` سمت کلاینت (`localStorage`) به عنوان کلید مالکیت ناشناس (قابل جعل و آسیب‌پذیر در XSS) | **High** | Technical Gap / Product Decision | `abr-energy-frontend/src/api/axios.ts:22-37`, `energy_card.py:42-68` |
| `PRIV-01` | نبود سیاست و مکانیزم خودکار Data Retention / TTL برای شماره تماس و داده‌های نشست | **High** | Product Decision | `models.py` (`EnergyCard`, `CalculationHistory`, `UserProgress`) |
| `PRIV-02` | نبود Endpoint حذف خودکاربر حساب و ماندن `EnergyCard.phone_number` با `on_delete=SET_NULL` پس از حذف `User` | **High** | Technical Gap / Product Decision | `auth.py:129`, `models.py:410-416` |
| `ENG-02` | یکسان بودن `psh_value = 6.50` در `zone_1` و `zone_2` و تاییدنشده بودن نگاشت زون‌ها | **High** | Engineering Decision | `seed_calculator_foundation.py:17-66`, `city-zone-psh-audit.log` |
| `ENG-03` | نبود کامل سرویس SMS/OTP؛ تایید شماره موبایل عملیاتی نیست (`phone_verified=False`) | **High** | Product / Engineering Decision | `AbrEnergy/apps/users/`, `energy_card.py:190` |
| `MIG-01` | برگشت‌ناپذیری توکن‌های خام در Rollback مایگریشن `0008 -> 0007` و نبود بکاپ خودکار | **High** | Technical Gap | `0008_energycardsharetoken_token_hash.py`, `migration-isolated-check.log` |
| `SEC-03` | نبود `select_for_update` و `UniqueConstraint` برای تک‌تایی توکن فعال یک کارت در همزمانی | Medium | Technical Gap | `models.py:471`, `energy_card.py:205,287` |
| `SEC-04` | نبود بررسی مالکیت هنگام تولید PDF از `history_id` در `export_calculation_pdf` | Medium | Technical Gap | `calculator.py:150-154` |
| `GAM-01` | نبود `select_for_update` / `F()` / مدیریت `IntegrityError` در گیمیفیکیشن همزمان | Medium | Technical Gap | `gamification.py:226-247,319-330` |
| `PRIV-04` | ثبت `email` و `full_name` در `ActivityLog.object_repr` / `changes` که پس از حذف `User` باقی می‌مانند | Medium | Technical Gap | `auth.py:158-159,191,207` |
| `PRIV-05` | اجباری بودن شماره موبایل برای دانلود PNG خصوصی به عنوان گیت تجاری | Medium | Product Decision | `serializers/energy_card.py:44-56` |
| `ENG-01` | نبود ضریب رسمی CO₂ و درختکاری (فعلاً غیرفعال و با `available: False` نمایش داده می‌شود) | Medium | Engineering Decision | `serializers/energy_card.py:105-109` |
| `TEST-01` | نبود تست Throttle برای کاربران احرازشده، نبود تست همزمانی و نبود تست منفی برای `export_calculation_pdf` | Medium | Technical Gap | `test_phase18_energy_card_gamification.py` |
| `SEC-05` | نبود `@throttle_classes` اختصاصی روی `get_energy_card` و `gamification_progress` | Low | Technical Gap | `energy_card.py:157,384` |
| `SEC-06` | Fallback ضعیف `Date.now()` در نبود `crypto` در `axios.ts` | Low | Technical Gap | `axios.ts:31` |
| `PRIV-03` | ذخیره نشدن `consent_version` و باقی ماندن `sharing_consent=True` پس از `revoke` | Low | Technical Gap | `models.py:448-451`, `energy_card.py:251` |
| `GAM-02` | امکان باز شدن `system_refiner` با تکرار بین ۲ پیکربندی | Low | Informational | `gamification.py:315-349` |

---

## ۳. مواردی که واقعاً پیاده‌سازی و تأیید شدند (Verified)

1. **ذخیره‌سازی هش توکن (`token_hash`)**: توکن با `secrets.token_urlsafe(32)` ساخته و صرفاً هش SHA-256 آن در `EnergyCardShareToken.token_hash` ذخیره می‌شود.
2. **چرخه حیات توکن و لغو فوری**: `revoke` و `regenerate-token` فوراً توکن‌های قبلی را باطل کرده و Endpoint عمومی `404` برمی‌گرداند.
3. **تفکیک و اجرای رضایت در Backend**: ساخت کارت خصوصی بدون شماره تماس و بدون انتشار عمومی امکان‌پذیر است؛ انتشار عمومی و دانلود PNG در Backend به ترتیب به `phone_consent` و `sharing_consent` مقید شده‌اند.
4. **عدم افشای PII در خروجی عمومی و PNG**: `PublicEnergyCardSerializer` و `render_energy_card_png` شماره تماس، ایمیل، `id` و `session_id` را افشا نمی‌کنند و PNG روی دیسک ذخیره نمی‌شود.
5. **ثبات فرمول‌های مهندسی و غیرفعال بودن CO₂**: فرمول‌های `0.76` و `1.25` دست‌نخورده‌اند و شاخص‌های زیست‌محیطی صادقانه `available: False` هستند.
6. **دستاورد انتشار کارت عمومی**: فقط در `publish_energy_card` و پس از تایید رضایت‌ها اعطا می‌شود.

---

## ۴. مواردی که در گزارش قبلی ادعا شده بودند اما شواهد کافی یا پوشش کامل نداشتند

1. **ادعای پوشش کامل Rate Limiting روی عملیات کارت (گزارش ۱۸.۱)**: در عمل کلاس `CardActionAnonRateThrottle` از `AnonRateThrottle` ارث می‌برد و **کاربران واردشده (Authenticated) را محدود نمی‌کند** (`SEC-01`). همچنین تست `CardActionAnonRateThrottle` در pytest وجود نداشت (`TEST-01`).
2. **ادعای اعتبارسنجی سراسری `X-Session-ID`**: فقط در `energy_card.py` و `solar_calculate` اعمال شده و در `off_grid_calculate` و `CalculationHistoryView` اعمال نشده است (`SEC-02`).
3. **رفتار Production در Redis و Playwright**: محیط Production در این ممیزی قابل آزمایش مستقیم نبود (`Not Verified` در سرور واقعی)، و تست Playwright به دلیل تغییر دادن دیتابیس زنده اجرا نشد.

---

## ۵. تصمیم‌های موردنیاز کارفرما (Product & Engineering Decisions)

1. **سیاست Data Retention**: تعیین مدت نگهداری شماره‌های تاییدنشده (`EnergyCard.phone_number`) و داده‌های نشست ناشناس پیش از حذف یا ناشناس‌سازی خودکار (`PRIV-01`).
2. **حذف حساب کاربری و شماره تماس**: تایید افزودن Endpoint حذف خودکاربر (`DELETE /users/me/`) و سیاست برخورد با `EnergyCard` و `ActivityLog` پس از حذف کاربر (`PRIV-02`).
3. **گیت شماره تماس برای دانلود PNG خصوصی**: آیا دانلود PNG خصوصی همچنان نیازمند شماره موبایل باشد یا بدون آن آزاد شود (`PRIV-05`).
4. **مهاجرت به `HttpOnly` Cookie**: تایید برنامه مهاجرت از `localStorage` + `X-Session-ID` (و در صورت تصمیم، JWT) به کوکی امن `HttpOnly` (`SEC-07`).
5. **انتخاب سرویس‌دهنده SMS/OTP**: انتخاب Gateway پیامکی و تامین دسترسی برای عملیاتی کردن `phone_verified` (`ENG-03`).
6. **اصلاح و تایید زون‌بندی و PSH**: رفع یکسان بودن `psh_value = 6.50` بین زون ۱ و زون ۲ و تایید مرزبندی رسمی شهر به زون برای ۱,۱۲۳ شهر (`ENG-02`).
7. **ضرایب زیست‌محیطی**: ارائه یا عدم ارائه ضریب رسمی CO₂ و معادل درختکاری برای فعال‌سازی این بخش (`ENG-01`).

---

## ۶. اصلاحات فنی پیشنهادی برای فازهای بعد

1. افزودن `UserRateThrottle` معادل برای عملیات کارت و عمومی (`CardActionUserRateThrottle`, `CardPublicUserRateThrottle`) یا ترکیب هر دو روی Endpointهای کارت، و افزودن Throttle به `get_energy_card` و `gamification_progress` (`SEC-01`, `SEC-05`).
2. استفاده یکسان از `_get_session_id(request)` در `off_grid_calculate` و `CalculationHistoryView` (`SEC-02`).
3. افزودن `_check_history_ownership(request, hist)` در `export_calculation_pdf` هنگام دریافت `history_id` (`SEC-04`).
4. افزودن `select_for_update()` روی `card` هنگام `publish`/`regenerate-token` و تعریف `UniqueConstraint(fields=["card"], condition=Q(is_active=True))` روی `EnergyCardShareToken` (`SEC-03`).
5. امن‌سازی همزمانی در `gamification.py` با `select_for_update()`, `F()` و مدیریت `IntegrityError` (`GAM-01`).
6. افزودن تست‌های منفی جدید برای موارد بالا (کاربران احرازشده، همزمانی، `off_grid_calculate`، `export_calculation_pdf`).
7. افزودن `consent_version` و پاک‌سازی `sharing_consent` / ثبت `revoked_consent_at` هنگام لغو (`PRIV-03`) و حذف PII از `ActivityLog` هنگام حذف کاربر (`PRIV-04`).

---

## ۷. ارزیابی آمادگی ورود به فاز ۱۹

پروژه **پیش از رفع یافته‌های High امنیتی و حریم خصوصی (`SEC-01`, `SEC-02`, `SEC-04`, `GAM-01`, `PRIV-02`) برای استقرار نهایی Production و توسعه قابلیت‌های حساس جدید در فاز ۱۹ آماده نیست**. توصیه می‌شود ابتدا یک فاز کوتاه سخت‌سازی (Hardening) برای رفع شکاف‌های فنی کشف‌شده اجرا شود و همزمان تصمیم‌های باز کارفرما (به‌ویژه زون‌بندی `6.50`، سیاست Retention، حذف حساب و OTP) اخذ گردد.
