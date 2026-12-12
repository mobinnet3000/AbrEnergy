# Phase 28 — Before / After Performance Comparison

**Test Conditions:** Local Next.js Production Build (`next start -p 3000`) + Django (`runserver 127.0.0.1:8000`) with isolated SQLite DB.  
*Note: INP and real VPS/network RTT are marked `NOT MEASURED` in this local automated run.*

## 1. Page Load Metrics (Before vs. After)

| Page | Viewport | Before Wall (ms) | After Wall (ms) | Before DCL (ms) | After DCL (ms) | Before LCP (ms) | After LCP (ms) | Before CLS | After CLS | Before JS (KB) | After JS (KB) |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Homepage | Desktop | 3442 | 1438 | 1425 | 36 | 1560 | 208 | 0.3379 | 0.1160 | 761 | 518 |
| Calculator | Desktop | 2850 | 1466 | 846 | 52 | 1520 | 352 | 0.0001 | 0.0285 | 841 | 566 |
| Products | Desktop | 4466 | 1385 | 2493 | 91 | 2568 | 128 | 0.0963 | 0.0966 | 773 | 503 |
| CalculationsHistory | Desktop | 3148 | 1317 | 1002 | 25 | 1096 | 188 | 0.0002 | 0.0001 | 490 | 490 |
| Admin | Desktop | 4423 | 1339 | 1809 | 26 | 1904 | 212 | 0.0001 | 0.0001 | 605 | 606 |
| Homepage | Tablet | 6519 | 1446 | 2334 | 112 | 2444 | 204 | 0.5418 | 0.0225 | 761 | 518 |
| Calculator | Tablet | 4582 | 1440 | 2538 | 124 | 2624 | 332 | 0.0001 | 0.3662 | 841 | 566 |
| Products | Tablet | 4807 | 1363 | 2686 | 79 | 2748 | 104 | 0.1583 | 0.1588 | 773 | 503 |
| CalculationsHistory | Tablet | 6907 | 1300 | 3173 | 23 | 3264 | 196 | 0.0004 | 0.0000 | 490 | 490 |
| Admin | Tablet | 4230 | 1326 | 755 | 22 | 840 | 188 | 0.0002 | 0.0000 | 605 | 606 |
| Homepage | Mobile | 3274 | 1426 | 1354 | 116 | 2044 | 156 | 0.0000 | 0.0006 | 761 | 518 |
| Calculator | Mobile | 2855 | 1415 | 911 | 31 | 1564 | 128 | 0.1536 | 0.2851 | 841 | 566 |
| Products | Mobile | 3881 | 1384 | 1877 | 86 | 1940 | 116 | 0.3922 | 0.3926 | 773 | 503 |
| CalculationsHistory | Mobile | 2682 | 1311 | 742 | 33 | 816 | 176 | 0.0008 | 0.0000 | 490 | 490 |
| Admin | Mobile | 3698 | 1363 | 1333 | 30 | 1424 | 244 | 0.0002 | 0.0000 | 605 | 606 |

- **INP:** `NOT MEASURED` (automated load script without user input events).
- **Production VPS TTFB:** `NOT MEASURED` (local environment only).

## 2. Backend Endpoint Query & Latency (Cache Hit)

| Endpoint | Before Queries | After Queries | Before (ms) | After (ms) |
|---|---:|---:|---:|---:|
| `/api/v1/site-config/` | 4 | 0 | 511.6 | 0.7 |
| `/api/v1/homepage/` | 22 | 0 | 37.8 | 1.2 |
| `/api/v1/calculator/catalog/appliances/` | 1 | 0 | 2.2 | 0.5 |
| `/api/v1/calculator/catalog/categories/` | 1 | 0 | 0.9 | 0.4 |
| `/api/v1/calculator/catalog/provinces/` | 1 | 0 | 1.1 | 0.4 |
| `/api/v1/calculator/catalog/cities/` | 1 | 0 | 1.4 | 0.6 |
| `/api/v1/calculator/catalog/zones/` | 1 | 0 | 0.9 | 0.4 |
| `/api/v1/calculator/catalog/panels/` | 1 | 0 | 1.0 | 0.4 |
