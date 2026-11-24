# گزارش نهایی فاز ۱۲.۴۵ — بازطراحی بصری صفحات محصولات و کاتالوگ AbarEnergy

**وضعیت نهایی:** `COMPLETE`  
**پروژه:** `AbarEnergy`  
**شاخه Git:** `master`  
**تاریخ اجرا:** ۲۱ آبان ۱۴۰۵ (`2026-11-12`)

---

## ۱. خلاصه اجرایی (Executive Summary)

در فاز ۱۲.۴۵، تمامی صفحات عمومی محصولات، دسته‌بندی‌ها و جزئیات محصول وب‌سایت **AbarEnergy** با تکیه بر هویت بصری سبز سازمانی (`#086634`، `#064B2B`، `#EAF4EE`، `#F4F8F5`، `#080B09`) و زبان طراحی **Precision Engineering & Industrial Clarity** بازطراحی شدند؛ بدون هیچ تغییری در Backend، API، Database، Authentication، RBAC، قراردادهای داده یا سیستم Modal/Dialog/Toast:

1. **بازطراحی فهرست محصولات و نوار فیلترها (`/[locale]/products`):** افزودن هیروی کاتالوگ مهندسی با پس‌زمینه گرید فنی (`tech-grid-bg`)، پنل تله‌متری داده‌های واقعی (تعداد محصولات و تعداد دسته‌بندی‌های ریشه)، نوار دسته‌بندی و فیلتر یکپارچه (`ProductFilters`)، شمارنده نتایج بومی‌سازی‌شده و Pagination منطبق با جهت `RTL/LTR`.
2. **ارتقای ساختار کارت‌های محصول و دسته‌بندی (`ProductCard` و `ProductCategoryCard`):** جداسازی کامل بلوک قیمت از دکمه CTA برای جلوگیری از تداخل خطی، افزودن برچسب دسته‌بندی سبز سازمانی، نوار تأکید بالایی در Hover، دکمه CTA تمام‌عرض و تنظیم گرید دسته‌بندی‌ها (`sm:grid-cols-2 lg:grid-cols-3`) برای تعادل بصری.
3. **بازطراحی سلسله‌مراتب دسته‌بندی‌ها (`/[locale]/products/category` و `/[locale]/products/category/[slug]`):** تبدیل دسته‌های اصلی به پنل‌های مهندسی با نوار کناری سبز (`border-s-4 border-s-primary`)، شماره‌گذاری فنی زیردسته‌ها (`01`، `02`...)، هیروی دوتایی دسته‌بندی همراه با تصویر واقعی یا شماتیک `TechnicalBlueprintPlaceholder` و نمایش آمار واقعی هر دسته.
4. **بازطراحی صفحه جزئیات محصول (`/[locale]/products/[slug]`):** چیدمان ۱۲ ستونه (`7/5`) در هیرو با پنل مشخصات هویتی (`SKU` با `tabular-nums-tech` و لینک دسته‌بندی)، کارت قیمت‌گذاری با نوار سبز، جدول مشخصات فنی به‌صورت Datasheet مهندسی (`ProductSpecifications`)، کارت‌های ویژگی‌های فنی (`ProductAttributes`)، اسناد قابل دانلود (`ProductDocuments`)، محصولات مرتبط (`RelatedProducts`) و باکس CTA صنعتی تیره (`#080B09`).
5. **رفع باگ کلیدهای تکراری React و بومی‌سازی اعداد:** اصلاح تابع `flattenCategoryTree` برای حذف تکرار کلیدها (`seen` Set) که باعث کاهش خطاهای کنسول از **۲۵۵** به **۰** شد، و جایگزینی فرمت سخت‌کدشده `'fa-IR'` با فرمت‌بندی بومی متناسب با زبان فعال (`fa-IR` / `en-US` / `ar-EG`).

---

## ۲. صفحات تغییرکرده

| ردیف | صفحه | مسیر نمونه | تغییرات کلیدی UI/UX |
| :--- | :--- | :--- | :--- |
| ۱ | **فهرست محصولات (`Products`)** | `/fa/products` | هیروی کاتالوگ با `tech-grid-bg` و تله‌متری واقعی، نوار فیلتر/جست‌وجو/مرتب‌سازی مهندسی، کارت‌های بازطراحی‌شده با CTA مجزا و Pagination سه‌زبانه |
| ۲ | **فهرست دسته‌بندی‌ها (`Categories Index`)** | `/fa/products/category` | هدر تاکسونومی صنعتی، نوار پرش سریع سبز سازمانی، پنل‌های دپارتمان با `border-s-primary` و کارت‌های زیردسته شماره‌گذاری‌شده |
| ۳ | **جزئیات دسته‌بندی (`Category Detail`)** | `/fa/products/category/cat-test-676034` | هیروی نامتقارن با تصویر یا شماتیک فنی، نشانگر تعداد محصولات و زیردسته‌ها و گرید محصولات |
| ۴ | **جزئیات محصول (`Product Detail`)** | `/fa/products/محصول-نمونه-ادمین-نمونه` | نمایشگر `7/5` گالری و خلاصه فنی، پنل `SKU`/دسته‌بندی، جدول Datasheet مشخصات فنی، اسناد، محصولات مرتبط و CTA صنعتی `#080B09` |

---

## ۳. فایل‌های تغییرکرده

### کامپوننت‌های عمومی محصولات (`src/components/products/public/`)
1. [ProductCard.tsx](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/abr-energy-frontend/src/components/products/public/ProductCard.tsx)
2. [ProductGrid.tsx](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/abr-energy-frontend/src/components/products/public/ProductGrid.tsx)
3. [ProductFilters.tsx](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/abr-energy-frontend/src/components/products/public/ProductFilters.tsx)
4. [ProductCategoryNavigation.tsx](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/abr-energy-frontend/src/components/products/public/ProductCategoryNavigation.tsx)
5. [ProductCategoryCard.tsx](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/abr-energy-frontend/src/components/products/public/ProductCategoryCard.tsx)
6. [ProductSpecifications.tsx](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/abr-energy-frontend/src/components/products/public/ProductSpecifications.tsx)
7. [ProductAttributes.tsx](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/abr-energy-frontend/src/components/products/public/ProductAttributes.tsx)
8. [ProductDocuments.tsx](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/abr-energy-frontend/src/components/products/public/ProductDocuments.tsx)
9. [RelatedProducts.tsx](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/abr-energy-frontend/src/components/products/public/RelatedProducts.tsx)

### صفحات مسیرهای عمومی (`src/app/[locale]/(public)/products/`)
10. [products-client.tsx](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/abr-energy-frontend/src/app/%5Blocale%5D/(public)/products/products-client.tsx)
11. [category-index-client.tsx](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/abr-energy-frontend/src/app/%5Blocale%5D/(public)/products/category/category-index-client.tsx)
12. [category-client.tsx](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/abr-energy-frontend/src/app/%5Blocale%5D/(public)/products/category/%5Bslug%5D/category-client.tsx)
13. [product-detail-client.tsx](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/abr-energy-frontend/src/app/%5Blocale%5D/(public)/products/%5Bslug%5D/product-detail-client.tsx)

### تست و ممیزی E2E افزوده‌شده
14. [phase-12.45-products-qa.spec.ts](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/abr-energy-frontend/e2e/phase-12.45-products-qa.spec.ts)

---

## ۴. نتایج واقعی تست‌ها و کنترل کیفیت

| بررسی | وضعیت | جزئیات واقعی مشاهده‌شده | مدرک / لاگ خام |
| :--- | :--- | :--- | :--- |
| **TypeScript (`tsc --noEmit`)** | `PASS` (`0`) | بدون خطای تایپ | [typecheck.log](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-12.45/evidence/typecheck.log) |
| **ESLint (فایل‌های تغییرکرده)** | `PASS` (`0`) | `0 errors`، `0 warnings` | [eslint.log](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-12.45/evidence/eslint.log) |
| **Vitest (تست‌های مرتبط)** | `PASS` (`0`) | **۹ فایل تست، ۶۰ تست پاس‌شده** (`product-card`، `product-catalog`، `product-detail-sections`، `product-gallery`، `product-price`، `products-url-flow`، `category-index`، `category-detail-flow`، `product-detail-breadcrumbs`) | [vitest.log](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-12.45/evidence/vitest.log) |
| **اسکرین‌شات و ممیزی مرورگر (`before` / `after`)** | `PASS` (`0`) | **۳۶ اسکرین‌شات قبل و ۳۶ اسکرین‌شات بعد** در ۳ زبان (`fa`/`en`/`ar`) و ۳ عرض (`1440px`، `768px`، `390px`)؛ ۰ Overflow افقی، ۰ تصویر خراب، ۰ خطای کنسول (کاهش از ۲۵۵ به ۰)، ۰ عبارت `AbrEnergy`/`ABRENERGY` و ۰ کلید ترجمه خام | [before-audit.json](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-12.45/evidence/before-audit.json)، [after-audit.json](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-12.45/evidence/after-audit.json)، [screenshot-inventory.md](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-12.45/evidence/screenshot-inventory.md) |
| **آزمایش تعاملی فیلتر، جست‌وجو و مرتب‌سازی** | `PASS` | جست‌وجوی `"اینورتر"` (`12 → 1` محصول)، مرتب‌سازی `-created_at` (`?ordering=-created_at`) و فیلتر ویژه‌ها (`?featured=true&ordering=-created_at`، `6` محصول) تایید شد | [after-audit.json](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-12.45/evidence/after-audit.json) |

---

## ۵. نکات و مشکلات باقیمانده

- **اسلاگ دسته آزمایشی در دیتابیس محلی:** اسلاگ کشف‌شده توسط اسکریپت ممیزی از لیست دسته‌ها `cat-test-676034` بود که فاقد محصول متصل است و حالت Empty State دسته را نمایش می‌دهد؛ در همین حین، نمایش واقعی محصولات و زیردسته‌ها روی صفحه `/products` و دسته‌های دارای محصول برقرار است.
- **تعداد محصولات در کاتالوگ محلی:** در دیتابیس محلی مجموعاً ۱۲ محصول منتشرشده وجود دارد (`PAGE_SIZE = 20`)، بنابراین کنترل‌های Pagination در حالت یک صفحه پنهان هستند و منطق رندر و جهت `RTL/LTR` دکمه‌های Pagination در کد بازطراحی و تایپ‌چک شده است.
- **نحوه اجرای ممیزی بدون برخورد با `AnonRateThrottle`:** برای جلوگیری از محدودیت نرخ درخواست ناشناس (`100/hour`) در بک‌اند محلی، اسکریپت Playwright از هدر `Authorization` در سطح درخواست شبکه و تغییر اندازه Viewport روی یک بارگذاری استفاده کرده است.
- **حفظ تغییرات Git و محدودیت‌ها:** تمامی تغییرات ثبت‌نشده قبلی دست‌نخورده باقی ماندند، سیستم Modal/Dialog/Toast تغییر نکرد و هیچ `commit` یا `push` انجام نشد.
