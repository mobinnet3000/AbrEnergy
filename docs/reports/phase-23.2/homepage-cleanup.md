# گزارش پاکسازی صفحه اصلی (Home Hero) — Phase 23.2

## ۱. محل دقیق یافته‌شده و تغییر
- فایل: [HomepageShowcase.tsx](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/abr-energy-frontend/src/components/home/HomepageShowcase.tsx#L82-L92)
- عناصر حذف‌شده: بلوک کامل `<div aria-hidden="true" ...>` شامل:
  - `AbarEnergy • PV / EPC`
  - `SOLAR ARCHITECTURE`
- نکته: نشان کپی‌رایت فوتر (`footer.tsx:192`) دست‌نخورده باقی ماند، زیرا درخواست مالک صرفاً حذف نوشته‌های کنار تصویر شناور صفحه اصلی بود.

## ۲. بررسی بصری و چندزبانه
- در هر سه زبان `fa`, `ar`, `en` و نمای موبایل (`390px`) و دسکتاپ (`1440px`) بررسی و در Playwright تایید شد.
- اسکرین‌شات قبل: `docs/reports/phase-23.2/evidence/01-before-home-hero-fa.png`
- اسکرین‌شات‌های بعد: `02-after-home-hero-fa.png`, `03-after-home-hero-ar.png`, `04-after-home-hero-en.png`, `05-after-home-hero-mobile-390.png`
