# Phase 28 — Performance Baseline Report

**Environment:** Local Production Build (`next build` + `next start -p 3000`, Django `runserver 127.0.0.1:8000` on isolated SQLite copy)  
**Measurement Tool:** Playwright Chromium (`perf_audit.mjs`) across 3 viewports: Desktop (`1440×900`), Tablet (`768×1024`), Mobile (`390×844`).

## 1. Baseline Metrics (Before Optimization)

| Page | Viewport | Wall (ms) | TTFB (ms) | DCL (ms) | Load (ms) | LCP (ms) | CLS | JS Transferred (KB) | Img (KB) | Font (KB) | Requests |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Homepage | Desktop | 3442 | 21 | 1425 | 2230 | 1560 | 0.3379 | 761 | 16 | 2 | 75 |
| Calculator | Desktop | 2850 | 14 | 846 | 1633 | 1520 | 0.0001 | 841 | 16 | 2 | 77 |
| Products | Desktop | 4466 | 8 | 2493 | 3263 | 2568 | 0.0963 | 773 | 16 | 2 | 74 |
| CalculationsHistory | Desktop | 3148 | 7 | 1002 | 1944 | 1096 | 0.0002 | 490 | 16 | 2 | 66 |
| Admin | Desktop | 4423 | 8 | 1809 | 3213 | 1904 | 0.0001 | 605 | 16 | 2 | 71 |
| Homepage | Tablet | 6519 | 12 | 2334 | 5306 | 2444 | 0.5418 | 761 | 16 | 2 | 75 |
| Calculator | Tablet | 4582 | 10 | 2538 | 3374 | 2624 | 0.0001 | 841 | 16 | 2 | 77 |
| Products | Tablet | 4807 | 8 | 2686 | 3605 | 2748 | 0.1583 | 773 | 16 | 2 | 74 |
| CalculationsHistory | Tablet | 6907 | 13 | 3173 | 5692 | 3264 | 0.0004 | 490 | 16 | 2 | 66 |
| Admin | Tablet | 4230 | 8 | 755 | 3017 | 840 | 0.0002 | 605 | 16 | 2 | 71 |
| Homepage | Mobile | 3274 | 10 | 1354 | 2068 | 2044 | 0.0000 | 761 | 16 | 2 | 75 |
| Calculator | Mobile | 2855 | 8 | 911 | 1645 | 1564 | 0.1536 | 841 | 16 | 2 | 77 |
| Products | Mobile | 3881 | 8 | 1877 | 2668 | 1940 | 0.3922 | 773 | 16 | 2 | 74 |
| CalculationsHistory | Mobile | 2682 | 7 | 742 | 1474 | 816 | 0.0008 | 490 | 16 | 2 | 66 |
| Admin | Mobile | 3698 | 7 | 1333 | 2481 | 1424 | 0.0002 | 605 | 16 | 2 | 71 |

## 2. Backend Baseline (Direct Django Client + `CaptureQueriesContext`)

| Endpoint | Status | SQL Queries | Response Time (ms) |
|---|---:|---:|---:|
| `/api/v1/site-config/` | 200 | 4 | 511.6 |
| `/api/v1/homepage/` | 200 | 22 | 37.8 |
| `/api/v1/products/` | 200 | 1 | 2.9 |
| `/api/v1/calculator/catalog/appliances/` | 200 | 1 | 2.2 |
| `/api/v1/calculator/catalog/categories/` | 200 | 1 | 0.9 |
| `/api/v1/calculator/catalog/provinces/` | 200 | 1 | 1.1 |
| `/api/v1/calculator/catalog/cities/` | 200 | 1 | 1.4 |
| `/api/v1/calculator/catalog/zones/` | 200 | 1 | 0.9 |
| `/api/v1/calculator/catalog/panels/` | 200 | 1 | 1.0 |

## 3. Root Causes Identified

1. **Render-blocking external Google Fonts CSS (`@import url('https://fonts.googleapis.com/...')` in `globals.css`)**: Blocked initial paint/DCL (up to 3.17s even on localhost) and caused font-swap layout shifts.
2. **Blocking `PageTransition` (`AnimatePresence mode="wait"`, `duration: 0.35`, `initial={{ opacity: 0 }}`)**: Delayed initial LCP and added 350ms+ exit/enter blocking on every internal navigation.
3. **Barrel import in `PublicLayout`**: Importing `ScrollProgress` from `@/components/home` pulled the entire homepage barrel (including `Hero3D` / `three` / `@react-three/fiber`) into shared public chunks.
4. **Heavy Calculator & Results components eagerly bundled**: `IsometricBuilding` and `EnergyCardModal` were statically imported on `/calculator` and `/calculator/results/[id]`.
5. **Duplicate API requests**: `HeroSection` fired `/products/featured/` while `useHomepage()` was still loading, and `AnonRateThrottle` (100/hr) triggered `429` retry/refetch storms during multi-page navigation.
6. **Uncached public Django endpoints**: `/homepage/` ran 22 SQL queries per request and `/site-config/` ran 4 SQL queries per request with no `Cache-Control` or server-side cache.
