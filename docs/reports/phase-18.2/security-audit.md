# ممیزی امنیت — فاز ۱۸.۲ (Security, Session, Rate Limiting & Anti-abuse Audit)

این سند نتایج ممیزی مستقل امنیتی پروژه **AbarEnergy** پس از فازهای ۱۸ و ۱۸.۱ را بر اساس بررسی مستقیم کد، تنظیمات، مایگریشن‌ها و تست‌های ایزوله ثبت می‌کند.

---

## ۱. امنیت Energy Card و Share Token

### ۱.۱. ذخیره‌سازی توکن (Token Storage)
- **تولید توکن (`Verified`)**: تابع `generate_share_token()` در `AbrEnergy/apps/calculator/models.py` (خطوط ۳۸۷–۳۸۹) از `secrets.token_urlsafe(32)` (۲۵۶ بیت آنتروپی رمزنگاری‌شده) استفاده می‌کند.
- **هش در حالت سکون (`Verified`)**: مدل `EnergyCardShareToken` (`AbrEnergy/apps/calculator/models.py`، خطوط ۴۷۱–۴۹۱) فقط فیلد `token_hash = models.CharField(max_length=64, unique=True, db_index=True)` دارد و تابع `hash_share_token()` (خطوط ۳۹۲–۳۹۴) هش SHA-256 هگزادسیمال ۶۴ کاراکتری تولید می‌کند.
- **مقایسه توکن ورودی (`Verified`)**: در `public_energy_card_detail` (`AbrEnergy/apps/calculator/api/v1/views/energy_card.py`، خطوط ۳۶۴–۳۷۴) و `download_energy_card_png` (خط ۳۴۶)، توکن خام ورودی ابتدا با `hash_share_token()` هش شده و سپس در ORM با `token_hash=token_hash` جست‌وجو می‌شود (جست‌وجوی ایندکس‌شده روی هش SHA-256).
- **عدم افشای توکن خام در `GET` مالک (`Verified`)**: `EnergyCardOwnerSerializer` (`AbrEnergy/apps/calculator/api/v1/serializers/energy_card.py`، خطوط ۵۹–۱۰۱) فقط `has_active_share_token: bool` برمی‌گرداند و توکن خام صرفاً در پاسخ `POST /publish/` و `POST /regenerate-token/` برگردانده می‌شود.
- **آثار باقی‌مانده در دیتابیس (`Verified`)**: مایگریشن `0008_energycardsharetoken_token_hash.py` ستون `token` را با `migrations.RemoveField` حذف کرده و مقادیر قبلی را در `token_hash` هش کرده است (تأییدشده روی دیتابیس ایزوله؛ ر.ک. `migration-audit.md`).

### ۱.۲. چرخه حیات توکن (Token Lifecycle)
- **انتشار، بازتولید، لغو و استفاده از توکن قدیمی (`Verified`)**:
  - `publish_energy_card` (`energy_card.py`، خطوط ۲۰۵–۲۱۱) و `regenerate_energy_card_token` (خطوط ۲۸۷–۲۹۵) همه توکن‌های فعال قبلی را `is_active=False, revoked_at=now` کرده و توکن جدید می‌سازند.
  - `revoke_energy_card` (خطوط ۲۵۰–۲۵۲) همه توکن‌های فعال را باطل و `card.is_public=False` می‌کند.
  - `public_energy_card_detail` (خطوط ۳۶۷–۳۷۳) همزمان `token_hash`, `is_active=True`, `card__is_public=True`, `card__sharing_consent=True` را چک می‌کند؛ بنابراین توکن قدیمی یا کارت لغوشده بلافاصله `404` برمی‌گرداند.
- **انقضای زمانی توکن (`Product Decision` / `Technical Gap`)**: مدل `EnergyCardShareToken` هیچ فیلد `expires_at` ندارد؛ توکن‌های عمومی تا زمان لغو یا بازتولید دستی توسط مالک، نامحدود معتبر می‌مانند.
- **نقص همزمانی در سطح Schema (`Technical Gap` — شناسه `SEC-03`)**: اگرچه `publish_energy_card` و `regenerate_energy_card_token` از `transaction.atomic()` استفاده می‌کنند، اما روی `EnergyCard` قفل `select_for_update()` نگرفته‌اند و مدل `EnergyCardShareToken` فاقد `UniqueConstraint(fields=["card"], condition=Q(is_active=True))` است. در درخواست‌های همزمان، امکان ایجاد بیش از یک توکن فعال همزمان برای یک کارت وجود دارد.

### ۱.۳. کنترل دسترسی (Authorization)
- **جداسازی مالکیت (`Verified`)**: `_check_history_ownership` و `_check_card_ownership` (`energy_card.py`، خطوط ۴۹–۶۸) دسترسی کاربر احرازشده را به `user_id == request.user.id` (یا `is_admin`) و دسترسی ناشناس را به `user_id is None` و تطابق `session_id` معتبر محدود می‌کنند.
- **دسترسی Admin (`Verified`)**: `AdminAchievementListCreateView` و `AdminAchievementDetailView` (`energy_card.py`، خطوط ۳۹۴–۴۰۶) از `permissions.IsAuthenticated, IsCalculatorAdmin` استفاده می‌کنند.
- **نقص کنترل دسترسی در خروجی PDF با `history_id` (`Technical Gap` — شناسه `SEC-04`)**: در `export_calculation_pdf` (`AbrEnergy/apps/calculator/api/v1/views/calculator.py`، خطوط ۱۵۰–۱۵۴)، هنگام ارسال `history_id`، رکورد `CalculationHistory` بدون فراخوانی `_check_history_ownership` واکشی و تبدیل به PDF می‌شود. با وجود UUID4 بودن `id`، نبود بررسی مالکیت یک نقص کنترل دسترسی است.

### ۱.۴. محدودسازی نرخ درخواست (Rate Limiting)
- **نقص بحرانی اعمال نشدن Throttle روی کاربران واردشده (`Technical Gap` — شناسه `SEC-01` | سطح: `High`)**:
  - کلاس‌های `CardActionAnonRateThrottle` (`card_action_anon = 15/minute`) و `CardPublicAnonRateThrottle` (`card_public_anon = 60/minute`) در `AbrEnergy/apps/core/throttles.py` (خطوط ۲۰–۴۶) از `AnonRateThrottle` ارث‌بری دارند.
  - در Django REST Framework، `AnonRateThrottle` برای هر درخواستِ کاربر احرازشده (`request.user.is_authenticated == True`) مقدار `None` برمی‌گرداند و هیچ محدودیتی اعمال نمی‌کند.
  - در نتیجه، **کاربران واردشده (Authenticated) بر روی Endpointهای `create_energy_card`, `publish_energy_card`, `revoke_energy_card`, `regenerate_energy_card_token`, `download_energy_card_png` و `public_energy_card_detail` از Throttleهای اختصاصی کارت کاملاً معاف هستند** (فقط محدودیت عمومی `user: 1000/hour` در `base.py` خط ۱۷۲ فعال است).
- **نبود `@throttle_classes` روی دو Endpoint (`Technical Gap` — شناسه `SEC-05`)**: توابع `get_energy_card` (`energy_card.py`، خط ۱۵۷) و `gamification_progress` (خط ۳۸۴) هیچ `@throttle_classes` اختصاصی ندارند (تنها به پیش‌فرض `anon: 100/hour` / `user: 1000/hour` متکی‌اند).
- **دور زدن با تغییر IP/Session و وضعیت Production (`Verified` با محدودیت)**:
  - `AnonRateThrottle` بر اساس IP (با `NUM_PROXIES = 1` در `AbrEnergy/config/settings/base.py` خط ۱۵۴) کلیدگذاری می‌شود، نه `X-Session-ID`. تغییر `X-Session-ID` محدودیت IP را دور نمی‌زند، اما تغییر IP (یا ثبت‌نام/ورود کاربر) آن را دور می‌زند.
  - در `production.py` (خطوط ۲۱–۲۵) `RedisCache` برای همگام‌سازی Throttle بین workerهای Gunicorn پیکربندی شده، اما در محیط این ممیزی روی Production واقعی اجرا و تست نشده است (`Not Verified` در محیط واقعی Production).

---

## ۲. بررسی Session ID (`X-Session-ID`) و امنیت مرورگر

- **تولید در Frontend (`Verified`)**: در `abr-energy-frontend/src/api/axios.ts` (خطوط ۲۲–۳۴)، ابتدا `crypto.randomUUID()` استفاده می‌شود؛ در نبود آن، از `crypto.getRandomValues(new Uint8Array(16))` استفاده می‌شود.
- **نقص Fallback ضعیف در محیط غیر Crypto (`Technical Gap` — شناسه `SEC-06`)**: در خط ۳۱ `axios.ts`، اگر هیچ‌کدام از `crypto.randomUUID` و `crypto.getRandomValues` موجود نباشند، رشته `sess-${Date.now()}-fallback-0000` تولید می‌شود که آنتروپی رمزنگاری ندارد (هرچند در مرورگرهای مدرن رخ نمی‌دهد).
- **ذخیره‌سازی و رفتار مرورگر (`Verified`)**: شناسه در `localStorage` با کلید `abarenergy_session_id` ذخیره می‌شود؛ بنابراین بین Tabهای یک مرورگر مشترک است، بین مرورگرهای مختلف مستقل است، و با پاک‌کردن Storage مرورگر از بین رفته و مالکیت کارت‌های قبلی ناشناس غیرقابل دسترسی می‌شود.
- **اعتبارسنجی در Backend و ناهماهنگی Endpointهای قدیمی (`Technical Gap` — شناسه `SEC-02` | سطح: `High`)**:
  - در `energy_card.py` (خطوط ۳۹–۴۶)، `_get_session_id` الگوی `^[A-Za-z0-9_-]{16,128}$` را اعمال می‌کند.
  - **اما** در `AbrEnergy/apps/calculator/api/v1/views/calculator.py`، Endpointهای `off_grid_calculate` (خط ۲۰۶) و `CalculationHistoryView.get_queryset` (خط ۲۳۰) مستقیماً `request.headers.get("X-Session-ID", ...)` را بدون `_get_session_id` می‌خوانند و الگوی Regex را اعمال نمی‌کنند!
- **ماهیت امنیتی `X-Session-ID` (`Technical Gap` — شناسه `SEC-07` | سطح: `High`)**:
  - `X-Session-ID` یک هدر ارسالی از سمت کلاینت است و توسط سرور امضا یا صادر نمی‌شود.
  - هر کاربری می‌تواند هر رشته دلخواه ۱۶ تا ۱۲۸ کاراکتری بسازد و اگر شناسه یک کاربر ناشناس دیگر (مثلاً از طریق XSS یا دسترسی فیزیکی به `localStorage`) به دست آید، امکان جعل کامل هویت نشست ناشناس، مشاهده کارت خصوصی، لغو اشتراک و دستکاری پیشرفت گیمیفیکیشن وجود دارد. بنابراین `X-Session-ID` در عمل به عنوان مکانیزم احراز مالکیت استفاده شده، در حالی که قابل جعل است.

---

## ۳. بررسی معماری مهاجرت به Cookie امن (`HttpOnly`)

بررسی وضعیت فعلی تنظیمات در `AbrEnergy/config/settings/base.py` (خطوط ۲۰۷–۲۳۵) و `production.py` (خطوط ۱۴–۱۶):
- `CORS_ALLOW_CREDENTIALS = True`، `CORS_ALLOW_HEADERS` شامل `"x-session-id"` است.
- `CSRF_COOKIE_HTTPONLY = True`، `CSRF_COOKIE_SAMESITE = "Lax"`، `SESSION_COOKIE_HTTPONLY = True`، `SESSION_COOKIE_SAMESITE = "Lax"` و در Production هر دو `*_COOKIE_SECURE = True` هستند.
- اما در Frontend (`axios.ts` خطوط ۵–۸) `withCredentials: true` تنظیم نشده و احراز هویت با JWT در `localStorage` (`access_token`, `refresh_token`) انجام می‌شود.

### پاسخ به ۵ پرسش کلیدی مهاجرت به `HttpOnly` Cookie:
1. **آیا مهاجرت ضروری است؟**
   - برای داده‌های صرفاً ماشین‌حساب ناشناس با ریسک پایین، قابل تعویق بود؛ **اما** با توجه به ذخیره `phone_number` و امکان لغو/تغییر کارت انرژی بر پایه `X-Session-ID` و نگهداری JWT در `localStorage`، مهاجرت به کوکی `HttpOnly` برای کاهش ریسک سرقت نشست از طریق XSS **قویاً توصیه می‌شود** (`Product Decision` / `Engineering Decision`).
2. **چه ریسک‌هایی را کاهش می‌دهد؟**
   - جلوگیری از خواندن شناسه نشست ناشناس (و در صورت مهاجرت JWT، توکن‌های دسترسی) توسط جاوااسکریپت در حملات XSS؛ حذف امکان جعل دلخواه `X-Session-ID` توسط کلاینت با استفاده از کوکی امضاشده سمت سرور (`SignedCookie` یا Session Backend).
3. **چه ریسک‌هایی را حل نمی‌کند؟**
   - حملات XSS همچنان می‌توانند در بستر مرورگر درخواست جعلی ارسال کنند (هرچند کوکی را سرقت نمی‌کنند)؛ دسترسی فیزیکی به پروفایل مرورگر همچنان کوکی فعال را دارد؛ نیاز به پیاده‌سازی دقیق CSRF Protection در درخواست‌های state-changing دارد.
4. **آیا معماری فعلی مانع اجرای آن است؟**
   - خیر، اما نیازمند هماهنگی زیرساختی است: تنظیم `withCredentials: true` در `axios.ts`، اطمینان از هم‌دامنه بودن (Same-Site یا زیر‌دامنه‌های یک دامنه اصلی مثل `app.domain.ir` و `api.domain.ir` با `SameSite=Lax`) و سازگاری با `CSRF_COOKIE_HTTPONLY` (توجه: اگر `CSRF_COOKIE_HTTPONLY = True` باشد، Next.js/Axios نمی‌تواند `csrftoken` را از `document.cookie` بخواند و باید از Endpoint اختصاصی یا تغییر آن به `False` مطابق الگوی CSRF استاندارد استفاده شود).
5. **پیشنهاد اجرایی مرحله بعد چیست؟**
   - طراحی فاز مستقل برای صدور کوکی `HttpOnly; Secure; SameSite=Lax` امضاشده توسط Django برای نشست ناشناس، جایگزینی تدریجی `X-Session-ID`، و تصمیم‌گیری درباره مهاجرت JWT به کوکی `HttpOnly`.

---

## ۴. بررسی Gamification و Anti-abuse

بررسی کد `AbrEnergy/apps/calculator/gamification.py`:
- **محاسبه در Backend و جلوگیری از تقلب کلاینت (`Verified`)**: در `solar_calculate` (`calculator.py`) و `energy_card.py`، مقادیر امتیاز، سطح و دستاوردها صرفاً در سرور محاسبه می‌شوند و فیلدهای ارسالی جعلی مانند `unlocked_achievement_codes` نادیده گرفته می‌شوند.
- **Idempotency و جلوگیری از دستاورد تکراری (`Verified`)**: `UserAchievement` دارای `UniqueConstraint` برای `(user, achievement)` و `(session_id, achievement)` است (`models.py`، خطوط ۵۴۸–۵۵۹) و `unlock_achievement` در بار دوم `None` برمی‌گرداند.
- **صحت شرط دستاورد «انتشار کارت عمومی» (`Verified`)**: `evaluate_card_shared_achievements` فقط در `publish_energy_card` (`energy_card.py`، خط ۲۰۱) پس از اعتبارسنجی شماره موبایل، `phone_consent=True` و `sharing_consent=True` فراخوانی می‌شود؛ بازکردن Modal یا کلیک دکمه بدون انتشار واقعی آن را فعال نمی‌کند.
- **نقص Race Condition در درخواست‌های همزمان (`Technical Gap` — شناسه `GAM-01` | سطح: `Medium`)**:
  - در `gamification.py` (خطوط ۲۲۶–۲۴۷ و ۳۱۹–۳۳۰)، `UserAchievement.objects.get_or_create` بدون مدیریت `IntegrityError` در `transaction.atomic()` و به‌روزرسانی `progress.total_points += ach.points` و `progress.calculations_count += 1` بدون `F()` یا `select_for_update()` انجام می‌شود. در درخواست‌های همزمان، احتمال خطای `IntegrityError` یا Lost Update در شمارنده‌ها و امتیاز وجود دارد.
- **منطق مقایسه پیکربندی (`Informational` — شناسه `GAM-02`)**: در `gamification.py` (خطوط ۳۱۵–۳۴۹)، `config_comparator` با تغییر یک پارامتر نسبت به آخرین محاسبه فعال می‌شود و `system_refiner` با `calculations_count >= 3 and has_compared_configs` باز می‌شود (یعنی جابه‌جایی ۳ باره بین ۲ پیکربندی هم آن را باز می‌کند، نه الزاماً ۳ پیکربندی متمایز).

---

## ۵. فهرست خلاصه یافته‌های امنیتی

| شناسه | عنوان | اهمیت | وضعیت | محل دقیق |
|---|---|---|---|---|
| `SEC-01` | معافیت کاربران واردشده از `CardActionAnonRateThrottle` و `CardPublicAnonRateThrottle` | High | Technical Gap | `AbrEnergy/apps/core/throttles.py:20-46` |
| `SEC-02` | نبود اعتبارسنجی Regex برای `X-Session-ID` در `off_grid_calculate` و `CalculationHistoryView` | High | Technical Gap | `AbrEnergy/apps/calculator/api/v1/views/calculator.py:206,230` |
| `SEC-03` | نبود `select_for_update` و `UniqueConstraint` برای تک‌تایی توکن فعال در هر کارت | Medium | Technical Gap | `AbrEnergy/apps/calculator/models.py:471`, `energy_card.py:205,287` |
| `SEC-04` | نبود بررسی مالکیت هنگام تولید PDF از `history_id` در `export_calculation_pdf` | Medium | Technical Gap | `AbrEnergy/apps/calculator/api/v1/views/calculator.py:150-154` |
| `SEC-05` | نبود `@throttle_classes` اختصاصی روی `get_energy_card` و `gamification_progress` | Low | Technical Gap | `AbrEnergy/apps/calculator/api/v1/views/energy_card.py:157,384` |
| `SEC-06` | Fallback ضعیف `Date.now()` در صورت نبود `crypto` در `axios.ts` | Low | Technical Gap | `abr-energy-frontend/src/api/axios.ts:31` |
| `SEC-07` | قابلیت جعل `X-Session-ID` به عنوان کلید مالکیت ناشناس در `localStorage` | High | Technical Gap / Product Decision | `abr-energy-frontend/src/api/axios.ts:22-37`, `energy_card.py:42-68` |
| `GAM-01` | نبود `select_for_update` / `F()` / مدیریت `IntegrityError` در گیمیفیکیشن همزمان | Medium | Technical Gap | `AbrEnergy/apps/calculator/gamification.py:226-247,319-330` |
| `GAM-02` | امکان باز شدن `system_refiner` با تکرار بین ۲ پیکربندی | Low | Informational | `AbrEnergy/apps/calculator/gamification.py:315-349` |
