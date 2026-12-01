# گزارش نهایی فاز ۱۸ — هویت انرژی، گیمیفیکیشن و کارت انرژی قابل اشتراک‌گذاری (AbarEnergy)

## ۱. خلاصه اجرایی

در فاز ۱۸، تجربه ماشین‌حساب خورشیدی **AbarEnergy** بدون تغییر در فرمول‌های مهندسی مصوب فازهای ۱۳ تا ۱۷، به یک تجربه تعاملی، پیشرفت‌محور و قابل اشتراک‌گذاری ارتقا یافت:

1. **کارت انرژی (Energy Card)**: پس از انجام محاسبه معتبر سمت سرور، کاربر می‌تواند پیش‌نمایش کارت هویت انرژی خورشیدی خود را مشاهده کند، نام نمایشی اختیاری اضافه نماید، با وارد کردن شماره موبایل و تایید رضایت صریح، تصویر PNG باکیفیت (`1200×675`) را دانلود کند یا لینک عمومی یکتا و غیرقابل حدس همراه با کد QR بسازد، کپی کند، به اشتراک بگذارد، توکن را بازتولید نماید یا اشتراک عمومی را لغو کند.
2. **سیستم گیمیفیکیشن (Gamification)**: سامانه دستاوردها و سطوح کاربری به‌صورت کامل در سمت سرور (Idempotent و مقاوم در برابر تقلب) پیاده‌سازی شد. دستاوردها هم در پنل ماشین‌حساب و هم بر روی کارت انرژی منعکس می‌شوند و از طریق پنل ادمین و API با کنترل دسترسی RBAC قابل مدیریت هستند.

---

## ۲. تصمیمات معماری و پایگاه داده

- **بک‌اند** ([models.py](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/AbrEnergy/apps/calculator/models.py) و مایگریشن [0007_achievement_energycard_energycardsharetoken_and_more.py](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/AbrEnergy/apps/calculator/migrations/0007_achievement_energycard_energycardsharetoken_and_more.py)):
  - مدل‌های `EnergyCard`، `EnergyCardShareToken`، `Achievement`، `UserAchievement` (با `UniqueConstraint` برای کاربران احرازشده و نشست‌های ناشناس) و `UserProgress`.
  - سرویس گیمیفیکیشن در [gamification.py](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/AbrEnergy/apps/calculator/gamification.py) و رندر تصویر PNG کارت در [card_image.py](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/AbrEnergy/apps/calculator/card_image.py).
- **قرارداد API و امنیت** ([energy_card.py](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/AbrEnergy/apps/calculator/api/v1/views/energy_card.py)، [serializers/energy_card.py](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/AbrEnergy/apps/calculator/api/v1/serializers/energy_card.py)، [urls/__init__.py](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/AbrEnergy/apps/calculator/api/v1/urls/__init__.py)):
  - ایجاد کارت (`POST /api/v1/calculator/cards/`)، جزئیات مالک (`GET /api/v1/calculator/cards/<id>/`)، انتشار عمومی (`POST .../publish/`)، لغو اشتراک (`POST .../revoke/`)، بازتولید توکن (`POST .../regenerate-token/`)، دانلود PNG (`POST .../download/`)، مشاهده عمومی (`GET /api/v1/calculator/cards/public/<token>/`)، پیشرفت گیمیفیکیشن (`GET /api/v1/calculator/gamification/progress/`) و CRUD ادمین (`GET/POST/PATCH/DELETE /api/v1/calculator/admin/achievements/`).
  - محدودسازی نرخ درخواست (`CardPublicAnonRateThrottle`: `60/minute` و `CardActionAnonRateThrottle`: `15/minute`) و ثبت رویدادهای حساس در `ActivityLog`.
- **فرانت‌اند**:
  - اتصال نشست ناشناس پایدار با `X-Session-ID` در [axios.ts](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/abr-energy-frontend/src/api/axios.ts) و افزودن `x-session-id` به `CORS_ALLOW_HEADERS` در [base.py](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/AbrEnergy/config/settings/base.py).
  - کامپوننت‌های [EnergyCardVisual.tsx](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/abr-energy-frontend/src/components/calculator/EnergyCardVisual.tsx)، [EnergyCardModal.tsx](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/abr-energy-frontend/src/components/calculator/EnergyCardModal.tsx)، [GamificationPanel.tsx](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/abr-energy-frontend/src/components/calculator/GamificationPanel.tsx) و [QrCodeSvg.tsx](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/abr-energy-frontend/src/components/calculator/QrCodeSvg.tsx).
  - صفحه عمومی کارت در [energy-card/[token]/page.tsx](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/abr-energy-frontend/src/app/%5Blocale%5D/(public)/energy-card/%5Btoken%5D/page.tsx) و صفحه مدیریت ادمین در [admin/achievements/page.tsx](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/abr-energy-frontend/src/app/%5Blocale%5D/admin/achievements/page.tsx).
  - بومی‌سازی کامل سه‌زبانه در `fa.json`، `en.json` و `ar.json`.

---

## ۳. کاتالوگ دستاوردها (Achievement Catalog)

| کد | عنوان فارسی | امتیاز | شرط بازشدن سمت سرور |
|---|---|---|---|
| `first_calculation` | نخستین محاسبه خورشیدی | ۲۵ | اولین محاسبه موفق سرور |
| `first_appliance_config` | چیدمان کامل مصرف‌کننده‌ها | ۲۵ | محاسبه با حداقل ۲ تجهیز فعال |
| `multi_category_explorer` | کاشف دسته‌بندی تجهیزات | ۳۰ | بررسی حداقل ۳ دسته‌بندی متمایز کاتالوگ |
| `solar_panel_matched` | پیشنهاد پنل خورشیدی | ۲۵ | دریافت پیشنهاد معتبر تعداد و ظرفیت پنل |
| `config_comparator` | مقایسه‌گر سناریوها | ۳۵ | محاسبه حداقل ۲ پیکربندی متمایز |
| `energy_card_created` | سازنده کارت انرژی | ۴۰ | ساخت کارت انرژی از یک محاسبه معتبر |
| `energy_card_shared` | سفیر انرژی خورشیدی | ۵۰ | انتشار کارت با رضایت صریح و توکن فعال |
| `system_refiner` | بهینه‌ساز سیستم خورشیدی | ۳۵ | بازبینی و محاسبه حداقل ۳ سناریو با پیکربندی متمایز |

---

## ۴. حریم خصوصی، رضایت و شاخص‌های زیست‌محیطی

جزئیات کامل در [privacy-and-sharing.md](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-18/privacy-and-sharing.md) و [implementation-details.md](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-18/implementation-details.md) مستند شده است:
- هیچ سرویس ارسال پیامک/OTP در مخزن موجود نیست؛ بنابراین `phone_verified` همواره `False` ثبت می‌شود و در رابط کاربری نیز عدم تایید پیامکی به‌صراحت اطلاع‌رسانی می‌گردد.
- شماره موبایل، ایمیل، شناسه‌های داخلی و فهرست تجهیزات خصوصی هرگز در پاسخ عمومی کارت (`PublicEnergyCardSerializer`) قرار نمی‌گیرند.
- هیچ ضریب رسمی برای کاهش `CO2`، معادل درختکاری یا صرفه‌جویی سوخت در مخزن تصویب نشده است؛ بنابراین این شاخص‌ها غیرفعال و به‌صورت صریح به‌عنوان «در انتظار ضرایب رسمی شبکه» علامت‌گذاری شده‌اند.

---

## ۵. نتایج اجرای تست‌ها و دروازه‌های رگرسیون (پس از آخرین ویرایش)

| بررسی | دستور اجراشده | نتیجه | تعداد تست | Exit Code | فایل لاگ |
|---|---|---|---|---|---|
| تست‌های کامل بک‌اند | `python -m pytest -q` | **PASS** | **467 passed** | `0` | [backend-tests.log](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-18/evidence/backend-tests.log) |
| تست‌های واحد فرانت‌اند | `npm run test` (`vitest run`) | **PASS** | **116 files / 834 passed** | `0` | [frontend-tests.log](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-18/evidence/frontend-tests.log) |
| بررسی تایپ TypeScript | `npm run typecheck` (`tsc --noEmit`) | **PASS** | — | `0` | [typecheck.log](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-18/evidence/typecheck.log) |
| بررسی کیفیت کد ESLint | `npm run lint` | **PASS** | 0 errors (53 warnings) | `0` | [eslint.log](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-18/evidence/eslint.log) |
| بیلد تولیدی Next.js | `npm run build` (`next build`) | **PASS** | — | `0` | [next-build.log](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-18/evidence/next-build.log) |
| تست واقعی مرورگر فاز ۱۸ | `npx playwright test -c e2e/playwright.phase18.config.ts` | **PASS** | **1 passed** | `0` | [playwright-phase18.log](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-18/evidence/playwright-phase18.log) |
| رگرسیون Playwright فاز ۱۷ | `npx playwright test -c e2e/playwright.phase17.config.ts` | **FAIL** *(پیش‌زمینه/پورتال Base UI در اسکرول دکمه غیرفعال‌سازی)* | 0 passed / 1 failed (timeout 90s) | `1` | [playwright-phase17-regression.log](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-18/evidence/playwright-phase17-regression.log) |

---

## ۶. فهرست شواهد تصویری (`docs/reports/phase-18/evidence/`)

- [01-before-calculator-desktop.png](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-18/evidence/01-before-calculator-desktop.png) — وضعیت اولیه ماشین‌حساب و پنل گیمیفیکیشن (Desktop 1440px)
- [02-after-calculation-gamification-desktop.png](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-18/evidence/02-after-calculation-gamification-desktop.png) — پس از محاسبه سمت سرور، بازشدن دستاوردها و نمایش دکمه کارت انرژی
- [03-energy-card-preview-modal-desktop.png](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-18/evidence/03-energy-card-preview-modal-desktop.png) — مودال شیشه‌ای پیش‌نمایش کارت انرژی، فرم شماره تماس و چک‌باکس‌های رضایت صریح
- [04-energy-card-published-desktop.png](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-18/evidence/04-energy-card-published-desktop.png) — وضعیت پس از انتشار عمومی با لینک یکتا، کد QR و دکمه‌های کپی/بازتولید/لغو
- [05-public-energy-card-desktop.png](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-18/evidence/05-public-energy-card-desktop.png) — صفحه عمومی کارت انرژی در دسکتاپ (1440px)
- [06-public-energy-card-tablet-768.png](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-18/evidence/06-public-energy-card-tablet-768.png) — صفحه عمومی کارت انرژی در تبلت (768px)
- [07-public-energy-card-mobile-390.png](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-18/evidence/07-public-energy-card-mobile-390.png) — صفحه عمومی کارت انرژی در موبایل (390px)

---

## ۷. محدودیت‌های شناخته‌شده و موارد معوق

1. **تایید پیامکی شماره موبایل (OTP/SMS)**: به دلیل نبود سرویس‌دهنده پیامکی در مخزن، شماره موبایل با وضعیت `phone_verified=False` ثبت می‌شود.
2. **شاخص‌های زیست‌محیطی (CO2، درختکاری، صرفه‌جویی سوخت)**: تا تصویب رسمی ضرایب انتشار شبکه سراسری غیرفعال باقی مانده‌اند.
3. **سیاست نگهداری داده (Data Retention)**: مدت زمان نگهداری و زمان‌بندی پاک‌سازی خودکار شماره‌های ثبت‌شده نیازمند تصمیم نهایی محصول/حقوقی است.
4. **رگرسیون Playwright فاز ۱۷**: تست `phase-17-interactive-builder.spec.ts` در خط ۱۶۵ (`غیرفعال کردن تجهیز`) به دلیل هم‌پوشانی پورتال منوی کشویی Base UI / هدر ثابت هنگام اسکرول با خطای Timeout مواجه شد و بدون تغییر فایل‌های فاز ۱۷ ثبت گردید.
