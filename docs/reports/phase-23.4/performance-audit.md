# ممیزی عملکرد (Performance)، SEO و دسترس‌پذیری — Phase 23.4

## ۱. حجم باندل Next.js Production Build (اندازه‌گیری واقعی)
- **Shared First Load JS:** `102 kB` (`chunks/1255` = `46 kB`، `chunks/4bd1b696` = `54.2 kB`)
- **Middleware:** `34.2 kB`
- **صفحه جدید `/[locale]/creator/ilia-jamali`:** `4.3 kB` (First Load JS: `229 kB`)
- **بیشترین حجم صفحات:** `/[locale]/preview/homepage` (`746 kB`)، `/[locale]/dashboard` (`589 kB`)، `/[locale]/calculator` (`518 kB`)، `/[locale]/admin/analytics` (`~450+ kB` به دلیل کتابخانه Recharts).
- **Lighthouse:** ابزار Lighthouse در این محیط اجرا نشده است و هیچ امتیاز تخمینی گزارش نمی‌شود (`NOT VERIFIED`).

## ۲. بهینه‌سازی Backend
- `dashboard/overview/` و `admin/analytics/` از کوئری‌های تجمیعی و `select_related` / `prefetch_related` استفاده می‌کنند.
- Indexهای تحلیلی در `calculator.0011_phase19_analytics_indexes` تعریف شده‌اند.

## ۳. SEO و دسترس‌پذیری (Accessibility)
- `robots.ts` و `sitemap.ts` برای صفحات عمومی فعال‌اند.
- صفحه مخفی `/[locale]/creator/ilia-jamali` از `sitemap.xml` و منوها حذف شده و دارای متادیتای صریح `robots: { index: false, follow: false, nocache: true }` است.
- پشتیبانی کامل از `prefers-reduced-motion` در کامپوننت `CreatorPortfolioClient.tsx` اعمال شده است.
- جهت `dir="rtl"` برای `fa`/`ar` و `dir="ltr"` برای `en` در سرتاسر صفحات رعایت شده است.
