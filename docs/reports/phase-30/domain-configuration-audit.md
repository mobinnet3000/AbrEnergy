# Phase 30 — Domain Configuration & Architecture Audit

## 1. Target Production Topology
- **Primary / Canonical Domain:** `https://abarenergy.com`
- **WWW Alias:** `https://www.abarenergy.com` (301 redirect to `https://abarenergy.com`)
- **VPS OS:** Ubuntu 24.04 LTS
- **VPS IPv4:** `2.188.205.135`
- **Routing Strategy:** Single-origin HTTPS via Nginx reverse proxy:
  - `/api/` -> Django/Gunicorn (`127.0.0.1:8000`)
  - `/admin/` -> Django/Gunicorn (`127.0.0.1:8000`) *(Next.js admin UI lives under `/fa/admin`, `/en/admin`, `/ar/admin`)*
  - `/static/` -> `/opt/abarenergy/AbrEnergy/staticfiles/`
  - `/media/` -> `/opt/abarenergy/AbrEnergy/media/`
  - `/_next/static/` & `/` -> Next.js (`127.0.0.1:3000`)

## 2. Backend API Base Path & Real URLs
- **Root URLConf** (`AbrEnergy/config/urls.py`):
  - `admin/` -> Django Admin
  - `api/v1/` -> `config.api_v1`
  - `api/schema/`, `api/docs/`, `api/redoc/` -> `drf_spectacular` OpenAPI/Swagger/ReDoc
- **API v1 Endpoints** (`AbrEnergy/config/api_v1.py`):
  - `GET /api/v1/health/` (unauthenticated DB readiness probe)
  - `/api/v1/auth/`, `/api/v1/users/`
  - `/api/v1/articles/`, `/api/v1/categories/`, `/api/v1/tags/`
  - `/api/v1/services/`, `/api/v1/service-categories/`
  - `/api/v1/projects/`
  - `/api/v1/products/`, `/api/v1/product-categories/`
  - `/api/v1/calculator/` (`calculate/`, `pdf/`, `off-grid/`, `history/`, `cards/`, `cards/public/<token>/`, `cards/<pk>/download/`, `catalog/*`)
  - `/api/v1/contact/`, `/api/v1/project-inquiry/`
  - `/api/v1/gallery/`, `/api/v1/media/`, `/api/v1/notifications/`
  - `/api/v1/site-config/`, `/api/v1/homepage/`
  - `/api/v1/admin/*`

## 3. Environment Variables Extracted from Code

### Backend (`AbrEnergy/config/settings/base.py`, `production.py`, `test.py`)
- `DJANGO_SETTINGS_MODULE` (`config.settings.production` in prod)
- `SECRET_KEY` (must not be `insecure-dev-key-change-in-production` in prod)
- `DEBUG` (forced `False` in `production.py`)
- `ALLOWED_HOSTS` (comma-separated)
- `CORS_ALLOWED_ORIGINS` (comma-separated)
- `CSRF_TRUSTED_ORIGINS` (comma-separated)
- `CSRF_COOKIE_DOMAIN`, `SESSION_COOKIE_DOMAIN`, `AUTH_COOKIE_DOMAIN` (leave empty/None for same-origin `abarenergy.com`)
- `NUM_PROXIES` (default `1` for Nginx in front of Gunicorn)
- `DB_ENGINE` (`postgresql`), `DB_NAME`, `DB_USER`, `DB_PASSWORD`, `DB_HOST`, `DB_PORT`
- `REDIS_URL`, `CELERY_BROKER_URL`, `CELERY_RESULT_BACKEND`
- `JWT_ACCESS_TOKEN_LIFETIME_MINUTES` (default `15`), `JWT_REFRESH_TOKEN_LIFETIME_DAYS` (default `7`)
- `ANON_SESSION_TTL_DAYS` (default `30`)
- `SITE_URL`, `SITE_NAME`
- `SENTRY_DSN`, `SENTRY_ENVIRONMENT`, `SENTRY_TRACES_SAMPLE_RATE` (optional)

### Frontend (`abr-energy-frontend/src/` & `next.config.ts`)
- `NEXT_PUBLIC_SITE_URL` (`https://abarenergy.com`)
- `NEXT_PUBLIC_API_URL` (`https://abarenergy.com/api/v1`)
- `NEXT_PUBLIC_HOMEPAGE_PREVIEW` (dev-only opt-in; unused in prod)
- `NEXT_DIST_DIR` (optional build directory override)
- `NODE_ENV=production`, `PORT=3000`

## 4. Website URL & Brand Sources (PDF, Energy Card, QR, SEO)
1. **Primary Database Source:** `SiteSettings.site_url` (`AbrEnergy/apps/core/models.py`, editable in Admin Panel -> Settings).
2. **Backend Fallback:** `settings.SITE_URL` in `AbrEnergy/apps/calculator/output_presenter.py:get_brand_context()`, then `"https://abarenergy.com"` (updated from legacy `"https://abrenv.com"`).
3. **PDF & Energy Card PNG:** `pdf_redesign.py` and `card_image.py` both consume `get_brand_context()`, so `site_url`, `site_display`, `logo_path`, and the local QR code target URL all derive from `SiteSettings.site_url` -> `settings.SITE_URL`.
4. **Frontend Energy Card & QR (`EnergyCardVisual.tsx`, `QrCodeSvg.tsx`):** Consumes `card.brand?.site_url` from the backend response; fallback updated from `https://abarenergy.ir` to `https://abarenergy.com`.
5. **SEO / Sitemap / Robots / Canonical / OpenGraph:** `siteUrl()` in `abr-energy-frontend/src/lib/media-url.ts` and `abr-energy-frontend/src/app/layout.tsx` derive from `NEXT_PUBLIC_SITE_URL`. `sitemap.ts` and `robots.ts` emit URLs for `/fa`, `/en`, `/ar`.
6. **Legacy Domain Cleanup Performed:**
   - `AbrEnergy/apps/core/models.py`: `SiteSettings.site_url` default changed from `https://abrenv.com` to `https://abarenergy.com` (with migration `0004_alter_sitesettings_site_url.py`).
   - `AbrEnergy/apps/calculator/output_presenter.py`: fallback changed from `https://abrenv.com` to `https://abarenergy.com`.
   - `abr-energy-frontend/src/components/calculator/QrCodeSvg.tsx`: fallback changed from `https://abarenergy.ir` to `https://abarenergy.com`.
   - `abr-energy-frontend/public/llms.txt`: all `https://abrenv.com` links updated to `https://abarenergy.com`.
   - `deploy/` templates & `.env.example` files updated from `example.com` / `abarenergy.ir` to `abarenergy.com`.
