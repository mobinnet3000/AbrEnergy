# Phase 28 — Performance Optimization Report

## 1. Frontend Optimizations Implemented

1. **Self-hosted `Vazirmatn` Fonts (`public/fonts/Vazirmatn-Regular.ttf`, `Vazirmatn-Bold.ttf`, `src/app/globals.css`)**:
   - Replaced the render-blocking `@import url('https://fonts.googleapis.com/...')` with local `@font-face` rules using `font-display: swap`.
   - Eliminated external DNS/TLS/CSS round-trips that stalled DCL and LCP.
2. **Removed Barrel Import in `PublicLayout` (`src/app/[locale]/(public)/layout.tsx`)**:
   - Changed `import { ScrollProgress } from "@/components/home"` to direct `import { ScrollProgress } from "@/components/home/ScrollProgress"`.
   - Prevented `Hero3D` / Three.js dependencies from leaking into non-homepage public routes.
3. **Non-blocking `PageTransition` (`src/components/shared/page-transition.tsx`)**:
   - Removed `AnimatePresence mode="wait"` (`initial={{ opacity: 0 }}`, 350ms exit/enter delay) that hid SSR content until hydration and slowed internal navigation.
4. **Package Import Optimization (`next.config.ts`)**:
   - Enabled `compress: true` and `experimental.optimizePackageImports` for `lucide-react`, `framer-motion`, `@radix-ui/react-icons`, and `recharts`.
5. **Code Splitting via `next/dynamic` (`calculator/page.tsx`, `calculator/results/[id]/page.tsx`)**:
   - Dynamically loaded `IsometricBuilding` and `EnergyCardModal` (`ssr: false`), reducing `/[locale]/calculator/results/[id]` First Load JS from **516 kB** to **412 kB** (`-104 kB`) and `/[locale]/preview/homepage` from **746 kB** to **497 kB** (`-249 kB`).
6. **Prevented Redundant Fetches (`HeroSection.tsx`, `homepage-client.tsx`, `use-api.ts`)**:
   - Passed `pending={isCmsPending}` to `HeroSection` so it does not fire `/products/featured/` while `useHomepage()` is in flight.
   - Added `gcTime: 15 * 60 * 1000` and `retryOnMount: false` on public read-only hooks (`useSiteSettings`, `useServices`, `useProjects`).

## 2. Backend Optimizations Implemented

1. **Versioned Public Read-Only Cache (`AbrEnergy/apps/core/cache_utils.py`, `apps/core/apps.py`)**:
   - Added `get_or_set_public()` with namespace version counters and `post_save` / `post_delete` invalidation signals on `SiteSettings`, `Appliance`, `ApplianceVariant`, `ApplianceCategory`, `SolarZone`, `Province`, `City`, `SolarPanel`, `HomepageConfig`, `HomepageSection`, `HomepageHero`, `HomepageVisual`, `Product`, `ProductCategory`, `Service`, `Project`, and `Article`.
2. **Cached Public Endpoints**:
   - `SiteSettingsPublicView` (`/api/v1/site-config/`) — keyed by scheme+host, `Cache-Control: public, max-age=60, stale-while-revalidate=300`.
   - `HomepagePublicView` (`/api/v1/homepage/`) — keyed by `language`, `Cache-Control: public, max-age=60, stale-while-revalidate=180`.
   - `public_appliances_catalog`, `public_categories_list`, `public_provinces_list`, `public_cities_list`, `public_zones_list`, `public_panels_list` — keyed by host/query params.
3. **Security Preserved**:
   - Zero personal, session, `CalculationHistory`, `EnergyCard`, or auth data is cached.
   - All permissions, ownership checks, CSRF, HttpOnly cookies, and DRF rate throttles remain intact.
