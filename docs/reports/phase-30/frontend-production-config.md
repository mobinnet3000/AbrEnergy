# Phase 30 — Frontend Production Configuration (`abr-energy-frontend`)

## 1. Same-Origin Production Variables
Configured via `/opt/abarenergy/abr-energy-frontend/.env.production` (template at `deploy/.env.frontend.production.example`):
```env
NODE_ENV=production
PORT=3000
NEXT_PUBLIC_SITE_URL=https://abarenergy.com
NEXT_PUBLIC_API_URL=https://abarenergy.com/api/v1
```
**Why absolute same-origin URL (`https://abarenergy.com/api/v1`) instead of relative `/api/v1`:**
1. Browser requests to `https://abarenergy.com/api/v1/...` are strictly **same-origin** with `https://abarenergy.com` (no CORS preflight, full `HttpOnly` + `SameSite=Lax` cookie support).
2. Next.js Server-Side Rendering (`fetchSiteConfig`, `sitemap.ts`, `product-metadata.ts`, `content-metadata.ts`) executes `fetch()` in Node.js, which requires a valid `https://` origin.
3. `next.config.ts` (`mediaRemotePatterns()`) and `src/lib/media-url.ts` (`apiOrigin()`) parse `new URL(NEXT_PUBLIC_API_URL)` to allow `https://abarenergy.com/media/**` in `next/image`.

## 2. SEO, Metadata, Sitemap, Robots & Locales
- `src/app/layout.tsx`: Sets `metadataBase: new URL(siteUrl())` -> `https://abarenergy.com` and loads dynamic favicon from `SiteSettings`.
- `src/app/sitemap.ts`: Generates multilingual entries (`/fa`, `/en`, `/ar`) with `alternates.languages` (`hreflang`) for static routes, products, categories, services, projects, and articles.
- `src/app/robots.ts`: Allows `/` and disallows `/admin/`, `/dashboard/`, `/*/admin/`, `/*/dashboard/`, `/*/login`, `/*/register`, `/*/forgot-password`; points `sitemap` to `https://abarenergy.com/sitemap.xml`.
- `public/llms.txt`: Updated all URLs from `https://abrenv.com` to `https://abarenergy.com`.

## 3. Calculator, PDF & Energy Card
- `src/api/axios.ts`: Uses `NEXT_PUBLIC_API_URL` with `withCredentials: true` and automatic CSRF token + JWT refresh interceptor.
- `src/components/calculator/EnergyCardVisual.tsx`: Uses `card.brand?.site_url` and `card.brand?.site_display` from backend `SiteSettings` / `SITE_URL`.
- `src/components/calculator/QrCodeSvg.tsx`: Fallback updated to `https://abarenergy.com`.
- `next.config.ts`: Keeps `next start` (`npm run start -- -p 3000 -H 127.0.0.1`) rather than `output: 'standalone'` to avoid manual `public/` and `.next/static/` copying during builds.
