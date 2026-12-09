# راهنمای توسعه Frontend (Next.js App Router)

## ۱. ساختار کلی پوشه `abr-energy-frontend/`
- `src/app/[locale]/`: مسیرهای مبتنی بر زبان (`fa`, `ar`, `en`) شامل `(public)`, `(auth)`, `dashboard`, `admin`, `preview`, `creator`.
- `src/api/`: کلاینت `axios.ts` و توابع فراخوانی ماژول‌ها (مانند `calculator.ts`).
- `src/components/`: کامپوننت‌های مشترک، `calculator/` (شامل `ApplianceCatalogGrid`, `SelectedAppliancesList`, `CustomApplianceDialog`, `isometric/`), `home/`, `layout/`, `portfolio/`.
- `src/config/navigation.ts`: ساختار منوی ادمین (`adminNavSections`) و نگاشت نقش‌ها.
- `src/lib/`: ابزارهای کمکی از جمله `admin-permissions.ts`، `psh-zones.ts`، `media-url.ts`، `creator-easter-egg.ts`.
- `locales/`: فایل‌های ترجمه `fa.json`، `ar.json`، `en.json`.

---

## ۲. اسکریپت‌های تاییدشده (`package.json`)
در مسیر `abr-energy-frontend/`:

```powershell
npm run dev          # اجرای سرور توسعه Next.js
npm run typecheck    # بررسی TypeScript (tsc --noEmit)
npm run lint         # بررسی ESLint
npm test             # اجرای تست‌های Vitest (vitest run)
npm run build        # ساخت نسخه Production (next build)
npm run start        # اجرای نسخه ساخته‌شده (next start)
npm run test:e2e     # اجرای تست‌های Playwright
```

---

## ۳. نکات کلیدی پیاده‌سازی Frontend
1. **مدیریت تصاویر (`next.config.ts`):** دامنه‌های مجاز `images.remotePatterns` شامل `http://localhost:8000/media/**`، `http://127.0.0.1:8000/media/**` و دامنه استخراج‌شده از `NEXT_PUBLIC_API_URL` هستند.
2. **ریدایرکت‌های موقت (`next.config.ts`):** مسیر `/[locale]/admin/project-inquiries/:id*` به `/[locale]/admin/inquiries/:id*` ریدایرکت می‌شود.
3. **فراخوانی API و احراز هویت:** کلاینت `axios` کوکی‌های `HttpOnly` و هدر `X-CSRFToken` را مدیریت می‌کند؛ هیچ توکن JWT در `localStorage` ذخیره نمی‌شود.
4. **محاسبه و نمای ایزومتریک:** نمای ایزومتریک ماشین‌حساب با SVG خالص دو‌بعدی پیاده‌سازی شده و حداکثر ۱۲ پنل بصری روی سقف رندر می‌کند (`MAX_ROOF_VISUAL_PANELS = 12`).
5. **کنترل دسترسی UI (`admin-permissions.ts`):** توابع `canAccessAdminShell`, `canManageCalculatorCatalog`, `canManageZoning`, `canViewAnalytics` فقط برای نمایش/مخفی‌سازی UI هستند و جایگزین کنترل دسترسی سرور نیستند.

---

## مستندات مرتبط
- [مرجع مسیرهای رابط کاربری (`Routes`)](../reference/routes-reference-fa.md)
- [مرجع نقش‌ها و مجوزها](../reference/roles-and-permissions-reference-fa.md)
