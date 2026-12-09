# AbrEnergy Technical & Maintenance Documentation

> [!IMPORTANT]
> This technical manual is intended for developers, DevOps engineers, and system maintainers. All facts are verified directly against the current repository (`master` @ `161bec0`).

---

## 1. System Architecture

AbrEnergy uses a **decoupled full-stack architecture**:
- **Backend API:** Django 5.2.16 + Django REST Framework + SimpleJWT + drf-spectacular (`AbrEnergy/`)
- **Frontend Web App:** Next.js 15.5.21 (App Router) + React 19.2.4 + TypeScript 5.6 + Tailwind CSS 4 + TanStack Query + Zustand (`abr-energy-frontend/`)
- **Database:** PostgreSQL 16 (`config/settings/base.py`; SQLite only when `DB_ENGINE=sqlite` is explicitly set)
- **Cache & Task Queue:** Redis 7 + Celery (`config/celery.py`, defined in `docker-compose.prod.yml`)
- **Reverse Proxy:** Nginx 1.25 (`AbrEnergy/docker/nginx/nginx.conf`)

---

## 2. Backend Applications (`AbrEnergy/apps/`)

Twelve Django apps are registered in `INSTALLED_APPS`:
1. `apps.users`: Custom `User` model (`UUID` PK, `USERNAME_FIELD = "email"`, 9 `UserRole` choices), JWT auth, and DRF permission classes (`permissions.py`).
2. `apps.core`: `SiteSettings` (singleton `pk=1`), `ActivityLog`, `SeoKeyword`, `ActivityLogMiddleware`, `clean_html()` (`core/sanitizer.py`), dashboard aggregates, and `/api/v1/health/`.
3. `apps.articles`: `Article`, `ArticleTranslation`, `ArticleImage`, `Category`, `Tag`.
4. `apps.services`: `Service`, `ServiceTranslation`, `ServiceCategory`.
5. `apps.projects`: `Project`, `ProjectTranslation`, `ProjectImage`.
6. `apps.products`: `ProductCategory`, `Product`, `ProductTranslation`, `ProductImage`, `ProductDocument`, `ProductAttributeDefinition`, `ProductAttributeValue`, `ProductSpecification`, `ProductPrice`, `SlugHistory`.
7. `apps.homepage`: `HomepageConfig` (singleton `pk=1`), `HomepageSection`, relation tables, `HomepageVisual`, and signed preview tokens (`preview_tokens.py`).
8. `apps.media_manager`: `MediaFile` with strict extension/size/Pillow/`%PDF-` validation and `{subfolder}/{uuid}.{ext}` storage.
9. `apps.gallery`: `GalleryCategory`, `GalleryImage`.
10. `apps.contacts`: `ContactRequest`, `ProjectInquiry`.
11. `apps.notifications`: `Notification` (strictly scoped to `recipient=request.user`).
12. `apps.calculator`: `CalculationHistory` and placeholder `calculate_off_grid` (**final engine PENDING CLIENT INPUT**).

---

## 3. Frontend Structure (`abr-energy-frontend/src/`)

- **App Router (`src/app/[locale]/`):**
  - `(public)/`: Home, `/products`, `/products/category/[slug]`, `/products/[slug]`, `/services`, `/projects`, `/articles`, `/gallery`, `/downloads`, `/calculator`, `/contact`, `/about`.
  - `(auth)/`: `/login`, `/register`, `/forgot-password`.
  - `dashboard/`: Customer portal (`/dashboard`, `/profile`, `/notifications`, `/calculations`).
  - `admin/`: Staff CMS (`/admin`, `/users`, `/settings`, `/activity-log`, `/seo`, `/products`, `/articles`, `/services`, `/projects`, `/gallery`, `/media`, `/categories`, `/tags`, `/contacts`, `/inquiries`, `/notifications`, `/content/homepage`).
  - `preview/`: Signed preview routes (`/preview/homepage`, `/preview/products/[id]`, `/preview/products/category/[id]`).
- **State & Networking:** `src/stores/auth-store.ts` (Zustand + `localStorage` JWT), `src/api/axios.ts` (auto-refresh interceptor + `Accept-Language`), `src/lib/sanitize.ts` (DOMPurify).

---

## 4. Authentication, RBAC & Security

- **JWT (`SIMPLE_JWT`):**
  - `ACCESS_TOKEN_LIFETIME`: default **15 minutes** (`JWT_ACCESS_TOKEN_LIFETIME_MINUTES`)
  - `REFRESH_TOKEN_LIFETIME`: default **7 days** (`JWT_REFRESH_TOKEN_LIFETIME_DAYS`)
  - `ROTATE_REFRESH_TOKENS = True`, `BLACKLIST_AFTER_ROTATION = True`
- **DRF Throttling:**
  - `anon`: `100/hour` | `user`: `1000/hour` | `auth_anon`: `10/minute` | `auth_user`: `30/minute` | `inquiry_anon`: `5/minute` | `/health/`: exempt.
- **Permission Classes (`AbrEnergy/apps/users/api/v1/permissions.py`):** `IsSuperAdmin`, `IsAdminUser`, `IsContentManager`, `IsEngineer`, `IsProductManager`, `IsSupportManager`, `IsSEOManager`, `IsStaffOrAnalyst`, `IsActivityLogViewer`, `IsOwner`, plus `IsSeoAccess` (`apps/core/api/v1/views/seo.py`).

---

## 5. Localization & RTL/LTR

- `src/i18n/config.ts` defines `locales = ['fa', 'ar', 'en']`, `defaultLocale = 'fa'`, and `activeLocales = ['fa']` (public/admin UI currently restricts active switching to Persian RTL while retaining `en`/`ar` translation infrastructure).
- `src/app/layout.tsx` sets initial `lang` and `dir` on `<html>`.

---

## 6. Environment, Setup & Verified Commands

### 6.1 Environment Variables (from `.env.example`, no secrets)
Key variables: `SECRET_KEY`, `DEBUG`, `DJANGO_SETTINGS_MODULE`, `DB_ENGINE`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`, `DB_HOST`, `DB_PORT`, `REDIS_URL`, `CELERY_BROKER_URL`, `CELERY_RESULT_BACKEND`, `SITE_URL`, `ALLOWED_HOSTS`, `CORS_ALLOWED_ORIGINS`, `CSRF_TRUSTED_ORIGINS`, `NUM_PROXIES`.

> [!WARNING]
> `config/settings/production.py` runs `assert_production_secret(SECRET_KEY)` and refuses to boot if `SECRET_KEY` is missing or left as the dev default.

### 6.2 Verified Repository Commands
```powershell
# Backend (from AbrEnergy/)
python manage.py migrate
python manage.py runserver 127.0.0.1:8000
python -m pytest

# Frontend (from abr-energy-frontend/)
npm run dev
npm run typecheck
npm run lint
npm test
npm run build
npm start
npx playwright test
```

---

## 7. Operational Readiness & Verification Status

| Capability | Status | Evidence & Notes |
|---|---|---|
| **Automated Test Suites** | **Implemented and verified** | 339 Pytest tests, 763 Vitest tests, Next.js build, and 18 Playwright E2E tests passed. |
| **Django Production Security Settings** | **Implemented, requires external configuration** | `production.py` configures SSL redirect, HSTS, and Redis cache; not executed against live prod host here. |
| **Docker Deployment (`docker-compose.prod.yml`)** | **Implemented but not verified** | Defines `db`, `redis`, `nginx`, `django`, `celery_worker`, `celery_beat`; note that no `frontend` service is defined in Compose and `nginx.conf` listens only on port 80 without TLS termination. |
| **Logging & Error Tracking** | **Implemented (ActivityLog) / External config (Sentry)** | `ActivityLog` DB audit trail is active and verified; Sentry requires `SENTRY_DSN`. |
| **Password Reset Email Flow** | **Not implemented** | `password_reset_request` only writes an `ActivityLog` entry and does not dispatch emails or reset tokens. |
| **Backup & Recovery** | **Not implemented / Not verified** | Only a `db_backups:/backups` volume mount exists in `docker-compose.prod.yml`; no backup scripts, cron jobs, or restore tests exist. |

---

## 8. Known System Limitations
1. JWT tokens are stored in `localStorage` rather than `HttpOnly` cookies.
2. Authenticated `GET` requests on shared `articles`, `services`, and `projects` views bypass the `published`/`active` filter for any logged-in user.
3. Solar calculator engine is preliminary (`PENDING CLIENT INPUT`).
4. `docker-compose.prod.yml` omits the Next.js frontend container and TLS certificates in Nginx.
