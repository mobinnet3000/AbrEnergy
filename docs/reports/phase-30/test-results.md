# Phase 30 — Verification & Test Results (Local Windows Environment)

> **Important Scope Note:** All checks below were executed on the local Windows development environment. Real Ubuntu 24.04 VPS, live Nginx, Certbot SSL, and live DNS (`abarenergy.com`) checks were **NOT** executed (per Phase 30 constraints) and must be verified on the VPS using `deploy/scripts/preflight.sh` and `deploy/scripts/smoke-test.sh`.

## 1. Backend Verification (`AbrEnergy/`)
| Check | Command | Result |
| :--- | :--- | :--- |
| Django system check | `python manage.py check` | **PASS** — `System check identified no issues (0 silenced).` |
| Migrations check | `python manage.py makemigrations --check --dry-run` | **PASS** — `No changes detected` (after generating `apps/core/migrations/0004_alter_sitesettings_site_url.py`) |
| Production deploy check | `python manage.py check --deploy --settings=config.settings.production` (with temp env `SECRET_KEY`, `ALLOWED_HOSTS`, `CORS_ALLOWED_ORIGINS`, `CSRF_TRUSTED_ORIGINS`) | **PASS** (exit 0) — 0 `security.W*` warnings; only pre-existing `drf_spectacular.W001`/`W002` OpenAPI schema hints |
| Full backend test suite | `python -m pytest -q` (`config.settings.test`, PostgreSQL `abrenv_test`) | **PASS** — **693 passed**, 1 warning in `30.80s` (covers auth, RBAC, cookies, SEO, SiteSettings, calculator, PDF RTL/fonts, Energy Card PNG, QR code) |

## 2. Frontend Verification (`abr-energy-frontend/`)
| Check | Command | Result |
| :--- | :--- | :--- |
| TypeScript check | `npm run typecheck` (`tsc --noEmit`) | **PASS** (exit 0) |
| ESLint | `npm run lint` (`eslint`) | **PASS** (exit 0; pre-existing warnings only, 0 errors) |
| Vitest unit/integration suite | `npm run test` (`vitest run`) | **PASS** — **128 test files passed, 896 tests passed** in `51.89s` (includes `robots.test.ts`, `phase28.test.tsx`, `EnergyCardVisual.test.tsx`, `media-url.test.ts`, `site-metadata.test.ts`, `content-metadata.test.ts`, `product-metadata.test.ts`) |
| Next.js production build | `NEXT_PUBLIC_SITE_URL=https://abarenergy.com NEXT_PUBLIC_API_URL=https://abarenergy.com/api/v1 NEXT_DIST_DIR=.next-phase30-check npm run build` | **PASS** (exit 0) — Compiled in `22.1s`, built `/fa`, `/en`, `/ar`, `/robots.txt`, `/sitemap.xml` |

## 3. Not Run in Local Environment (Requires Real VPS)
- `nginx -t` on Ubuntu 24.04 with `/etc/letsencrypt/live/abarenergy.com/` certificates
- `certbot certonly` & `certbot renew --dry-run`
- `systemctl start abarenergy-backend abarenergy-frontend`
- Live HTTP->HTTPS (`301`), `www`->apex (`301`), and `https://abarenergy.com` smoke tests
