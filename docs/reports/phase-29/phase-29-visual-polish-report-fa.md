# گزارش اصلاحات بصری و یکپارچه‌سازی واحدها — ادامه فاز ۲۹

**تاریخ:** ۱۴۰۵/۰۹/۲۳ (`2026-12-14`)  
**وضعیت نهایی:** PASS

---

## ۱. فهرست فایل‌های تغییرکرده

### Backend (`AbrEnergy`)
- `AbrEnergy/apps/calculator/card_image.py` — انتقال لوگوی کارت انرژی به بالای سمت چپ در هر سه زبان (`fa`/`en`/`ar`)، استفاده از کادر روشن متناسب با لوگوی اصلی (`140×56` با حفظ نسبت ابعاد `607×246`)، و تغییر واحد مصرف روزانه به `kWh/day`.
- `AbrEnergy/apps/calculator/output_presenter.py` — افزودن fallback به `solar.get("psh")` در `build_public_calculation_summary` جهت استخراج مطمئن زون تابش رسمی بدون نمایش عدد خام PSH.
- `AbrEnergy/apps/calculator/pdf_redesign.py` — بزرگ‌نمایی و قرارگیری لوگوی سربرگ PDF در کادر روشن (`102×42pt` متناسب با نسبت ابعاد)، اصلاح جداکننده شهر در سربرگ، اصلاح بخش سوم PDF (حذف کامل ردیف «منبع ضرایب برآورد»، نمایش نام رسمی زون تابش در جدول و تطبیق عنوان بخش سوم با محتوای واقعی جدول، و جایگزینی `CO₂` با `CO2` برای جلوگیری از افتادگی گلیف)، و تغییر واحد مصرف روزانه KPI به `kWh/day`.
- `AbrEnergy/apps/calculator/pdf_service.py` — هماهنگ‌سازی برچسب `kpi_energy_lbl` با `kWh/day` در سه زبان.
- `AbrEnergy/apps/calculator/tests/test_phase29_visual_polish.py` — تست‌های رگرسیون اختصاصی فاز ۲۹ (۷ تست).

### Frontend (`abr-energy-frontend`)
- `abr-energy-frontend/src/components/calculator/EnergyCardVisual.tsx` — تثبیت موقعیت لوگو در بالای سمت چپ (`dir="ltr"` روی ردیف سربرگ)، افزایش خوانایی و تناسب کادر لوگو (`h-12 sm:h-14` با `DEFAULT_LOGO_SRC`)، و تغییر واحد مصرف روزانه به `kWh/day`.
- `abr-energy-frontend/src/app/[locale]/(public)/calculator/results/[id]/page.tsx` — تغییر واحد مصرف روزانه در کارت خلاصه و مودال پیش‌نمایش PDF به `kWh/day`.
- `abr-energy-frontend/src/components/calculator/LiveEnergySummary.tsx` — تغییر واحد در tooltip دسته‌بندی به `kWh/day`.
- `abr-energy-frontend/src/components/calculator/SelectedAppliancesList.tsx` — تغییر واحد مصرف روزانه تجهیز به `kWh/day`.
- `abr-energy-frontend/src/app/[locale]/dashboard/calculations/page.tsx` — تغییر واحد مصرف روزانه در جدول، نمای موبایل و مودال جزئیات به `kWh/day`.
- `abr-energy-frontend/src/app/[locale]/dashboard/page.tsx` — تغییر واحد مصرف روزانه در لیست محاسبات داشبورد به `kWh/day`.
- `abr-energy-frontend/locales/fa.json`, `en.json`, `ar.json` — یکپارچه‌سازی کلیدهای `calculator.daily_consumption` و `calculator.kpi_kwh_day` با `kWh/day`.
- `abr-energy-frontend/src/components/calculator/phase28.test.tsx` — به‌روزرسانی assertionهای تست برای `kWh/day` و کانتینر چپ‌چین لوگوی کارت انرژی.

---

## ۲. توضیح تغییرات لوگوی Energy Card

- **ریشه مشکل قبلی:** لوگوی رسمی پروژه (`abr-energy-frontend/public/abar-energy-logo.png`) دارای ابعاد `607×246` (نسبت `2.47:1`) و رنگ سبز تیره و مشکی است. در `card_image.py` از `thumbnail((54, 54))` و در `EnergyCardVisual.tsx` از باکس مربعی `h-10 w-10` استفاده شده بود که باعث کوچک‌شدن شدید لوگو (~`54×22px` و `32×13px`) می‌شد؛ همچنین در نسخه PNG بدون پس‌زمینه روشن روی پس‌زمینه سبز تیره قرار می‌گرفت و در حالت RTL در سمت راست کارت چاپ می‌شد.
- **اصلاح انجام‌شده:**
  - در `card_image.py` لوگو در **بالای سمت چپ** (`x=56, y=38`) داخل یک pill سفید متمایز با حاشیه ظریف و ابعاد متناسب `140×56` (نسبت اصلی حفظ‌شده) قرار گرفت و عنوان/تاریخ/آدرس سایت با فاصله مناسب در سمت راست یا کنار آن چیده شدند.
  - در `EnergyCardVisual.tsx` ردیف سربرگ با `dir="ltr"` طوری تنظیم شد که لوگو همیشه در **بالای سمت چپ** با ارتفاع `h-12 sm:h-14` و عرض خودکار (`object-contain`) درون کادر روشن قرار بگیرد و با `DEFAULT_LOGO_SRC` هم‌منبع باشد.

---

## ۳. توضیح تغییرات لوگوی PDF

- **ریشه مشکل قبلی:** در `pdf_redesign.py` لوگو با `RLImage(..., width=42, height=42, kind="proportional")` مستقیماً روی بنر سبز تیره `#065F46` قرار می‌گرفت که عملاً لوگوی `607×246` را به `42×17pt` بسیار کوچک و کم‌کنتراست تبدیل می‌کرد.
- **اصلاح انجام‌شده:**
  - اندازه لوگو به `width=102, height=42, kind="proportional"` افزایش یافت (نسبت ابعاد حفظ شده و در سربرگ کاملاً خوانا است).
  - لوگو درون یک سلول سفید با پدینگ مناسب (`colWidths=[118]`) در بالاترین بخش سربرگ قرار گرفت و عرض جدول عنوان به `395pt` تنظیم شد تا هیچ تداخل یا بیرون‌زدگی در صفحات RTL و LTR رخ ندهد.
  - منبع لوگو همچنان از `brand["logo_path"]` (تنظیمات مشترک `SiteSettings` / `output_presenter.py`) خوانده می‌شود.

---

## ۴. عنوان و ساختار نهایی بخش سوم PDF

- **رفع ناهماهنگی عنوان و محتوا:**
  - در `output_presenter.py` استخراج `psh` به `solar.get("psh")` نیز متصل شد تا خروجی `calculate_solar_system` زون تابش معتبر را در خلاصه عمومی داشته باشد.
  - در `pdf_redesign.py` عنوان بخش سوم به‌صورت پویا با محتوای واقعی جدول هماهنگ می‌شود:
    - در صورت وجود زون تابش و داده‌های محیط‌زیستی: `۳. دسته‌بندی زون تابش و برآورد اثرات محیط‌زیستی` / `3. Solar Zone Classification & Estimated Environmental Impact`
    - در صورت نبود زون تابش: `۳. برآورد اثرات محیط‌زیستی` / `3. Estimated Environmental Impact`
    - در صورت وجود فقط زون تابش: `۳. دسته‌بندی زون تابش` / `3. Solar Zone Classification`
  - ردیف زون تابش فقط **نام رسمی زون** (مثلاً `شعله` / `Flare`) را بدون توضیحات اضافه و **بدون نمایش عدد خام PSH** نمایش می‌دهد.
- **حذف ضریب برآورد:**
  - ردیف `منبع ضرایب برآورد` / `Estimation Methodology Sources` و متن مربوط به ضریب شبکه (`Ember/OWID 2025` و توضیح ضریب) به‌طور کامل از PDF عمومی حذف شد.
- **ساختار نهایی جدول بخش سوم (در حالت کامل):**
  1. `زون تابش خورشیدی` → نام رسمی زون (`شعله` / `Flare`)
  2. `برآورد کاهش انتشار CO2 سالانه` → مقدار به `kg CO2e/yr` و `t/yr`
  3. `معادل تقریبی درختان شهری (US EPA)` → تعداد معادل درخت در سال

---

## ۵. فهرست محل‌هایی که واحد مصرف روزانه به `kWh/day` اصلاح شده است

1. کارت انرژی PNG (`AbrEnergy/apps/calculator/card_image.py`) — در سه زبان `fa`, `en`, `ar`
2. کارت انرژی Frontend (`abr-energy-frontend/src/components/calculator/EnergyCardVisual.tsx`)
3. PDF محاسبات (`AbrEnergy/apps/calculator/pdf_redesign.py` و `pdf_service.py`)
4. صفحه نتایج محاسبه (`abr-energy-frontend/src/app/[locale]/(public)/calculator/results/[id]/page.tsx` — کارت KPI و مودال پیش‌نمایش PDF)
5. خلاصه زنده مصرف انرژی (`abr-energy-frontend/src/components/calculator/LiveEnergySummary.tsx`)
6. لیست تجهیزات انتخاب‌شده (`abr-energy-frontend/src/components/calculator/SelectedAppliancesList.tsx`)
7. داشبورد کاربر و تاریخچه محاسبات (`abr-energy-frontend/src/app/[locale]/dashboard/calculations/page.tsx` و `dashboard/page.tsx`)
8. فایل‌های ترجمه (`abr-energy-frontend/locales/{fa,en,ar}.json`)

*(توجه: واحدهای توان `kW`، ظرفیت باتری `kWh` و انرژی سالانه `kWh/yr` بدون تغییر باقی مانده‌اند.)*

---

## ۶. نتایج کامل تست‌های Backend و Frontend

- **Backend (`python -m pytest apps/calculator/tests/ -q`):**
  - **۲۹۱ تست پاس‌شده (291 passed, 0 failed)** در `16.36s` (شامل ۷ تست جدید در `test_phase29_visual_polish.py` و تست‌های `test_phase28_redesign.py`, `test_phase19_6_pdf_rtl.py`, `test_phase19_9_pdf_fonts.py`, `test_phase18_energy_card_gamification.py`, `test_phase20_psh_zones_and_cities.py` و سایر تست‌های ماشین‌حساب).
- **Frontend Vitest (`npx vitest run ...`):**
  - **۶ فایل تست، ۳۰ تست پاس‌شده (30 passed, 0 failed)** در `4.61s`.
- **TypeScript (`npx tsc --noEmit`):**
  - بدون خطا (Exit Code `0`).
- **ESLint (`npm run lint`):**
  - بدون خطا (`0 errors, 55 warnings` — هشدارهای از پیش موجود).
- **Production Build (`npm run build`):**
  - بیلد تولیدی Next.js 15.5.21 با موفقیت کامل انجام شد (Exit Code `0`).

---

## ۷. تصاویر قبل و بعد از اصلاحات

- کارت انرژی (فارسی) قبل: [before_card_fa.png](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-29/assets/before_card_fa.png)
- کارت انرژی (فارسی) بعد: [after_card_fa.png](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-29/assets/after_card_fa.png)
- کارت انرژی (انگلیسی) قبل: [before_card_en.png](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-29/assets/before_card_en.png)
- کارت انرژی (انگلیسی) بعد: [after_card_en.png](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-29/assets/after_card_en.png)

---

## ۸. فایل‌های PDF فارسی و انگلیسی (قبل و بعد)

- PDF فارسی قبل: [before_report_fa.pdf](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-29/assets/before_report_fa.pdf)
- PDF فارسی بعد: [after_report_fa.pdf](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-29/assets/after_report_fa.pdf)
- PDF انگلیسی قبل: [before_report_en.pdf](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-29/assets/before_report_en.pdf)
- PDF انگلیسی بعد: [after_report_en.pdf](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-29/assets/after_report_en.pdf)

---

## ۹. مشکلات باقی‌مانده و محدودیت‌ها

- خروجی‌های PNG و PDF به‌صورت مستقیم تولید و در محیط نمایشگر داخلی بازبینی بصری شدند؛ اسکرین‌شات مرورگر Playwright از نمای زنده صفحه نتایج در این اجرا گرفته نشده است (نمای Frontend از طریق تست‌های Vitest/RTL و `next build` تأیید شده است).
- فایل‌های گزارش و تصاویر نمونه در `docs/reports/phase-29/assets/` برای مستندسازی قبل/بعد نگهداری شده‌اند.

---

## ۱۰. وضعیت Git قبل و بعد از اجرا

- **قبل از اجرا:** تغییرات قبلی کاربر در `card_image.py`, `isometric_renderer.py`, `EnergyCardVisual.tsx`, `brand-loading`, `not-found`, `deploy/`, `docs/reports/phase-29/FINAL-DEPLOYMENT-HANDOFF-FA.md` و `requirements/` وجود داشت و تماماً حفظ شدند.
- **پس از اجرا:** بدون استفاده از `git reset`، `git clean`، `git checkout`، `commit` یا `push`، تنها فایل‌های هدف این مرحله اصلاح و تست `test_phase29_visual_polish.py` و گزارش/نمونه‌های `docs/reports/phase-29/` اضافه شدند.
