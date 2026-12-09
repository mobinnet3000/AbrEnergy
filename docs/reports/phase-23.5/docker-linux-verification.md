# Phase 23.5 — Docker & Linux Verification

**Date:** 2026-12-08  
**Host Environment:** Windows 11 (`docker` not installed; `wsl` has no installed Linux distribution).

---

## 1. Execution Status

- **Docker / Linux Runtime Verification:** **`NOT VERIFIED` (Release Blocker)**
  - `Get-Command docker` returned nothing; `wsl -l -v` showed no installed Linux distribution.
  - Per Phase 23.5 strict rules, no Linux build or container run was simulated.

---

## 2. Static & Dependency Audit Findings

1. **Confirmed Defect Fixed — Missing `bleach` in `requirements/production.txt`:**
   - `AbrEnergy/apps/core/sanitizer.py:1` imports `bleach` at module import time.
   - `AbrEnergy/docker/Dockerfile:13` runs `pip install --no-cache-dir -r /app/requirements/production.txt` (and `production.txt` does NOT include `-r base.txt`).
   - `bleach>=6.0,<7.0` was present in `requirements/base.txt:19` but omitted from `requirements/production.txt`.
   - **Resolution:** Added `bleach>=6.0,<7.0` to `AbrEnergy/requirements/production.txt:19` so `base.txt` and `production.txt` are now aligned.

2. **Backend Docker & Compose (`AbrEnergy/docker/Dockerfile`, `AbrEnergy/docker-compose.prod.yml`):**
   - `Dockerfile`: `python:3.12-slim`, installs `gcc libpq-dev libjpeg-dev zlib1g-dev libpng-dev libmagic1 fonts-dejavu-core`, copies `requirements/base.txt` & `production.txt`, runs `gunicorn config.wsgi:application --bind 0.0.0.0:8000 --workers 4 --timeout 120`.
   - `docker-compose.prod.yml`: Defines `db` (`postgres:16-alpine`), `redis` (`redis:7-alpine`), `nginx` (`nginx:1.25-alpine`), `django` (runs `collectstatic --noinput && migrate --noinput && gunicorn ...`), `celery_worker`, `celery_beat`, with healthchecks on `db`, `redis`, `django` (`/api/v1/health/`), and `nginx`.

3. **Frontend Production Image Gap:**
   - **Finding:** `abr-energy-frontend/` has **no `Dockerfile`** and is **not included in `AbrEnergy/docker-compose.prod.yml`**.
   - **Impact:** Production deployment of the Next.js frontend must either add a `Dockerfile` + compose service or be deployed separately (e.g., Node/PM2/systemd behind Nginx).

4. **Vazirmatn Font Assets:**
   - Verified `AbrEnergy/apps/calculator/fonts/` contains `Vazirmatn-Regular.ttf`, `Vazirmatn-Bold.ttf`, and `OFL.txt`, which will be copied by `COPY . .` in `AbrEnergy/docker/Dockerfile:15`.

---

## 3. Mandatory Linux/Docker Gate Checklist (Must Run on Linux Runner Before Go-Live)

- [ ] `docker compose -f AbrEnergy/docker-compose.prod.yml config` (validate compose syntax)
- [ ] `docker build -f AbrEnergy/docker/Dockerfile -t abarenergy-backend:rc AbrEnergy/`
- [ ] Start isolated `db`, `redis`, `django`, `celery_worker`, `celery_beat`, `nginx` stack
- [ ] Verify `/api/v1/health/` returns `200 OK`
- [ ] Verify `import bleach, reportlab, arabic_reshaper, bidi` inside `django` container
- [ ] Verify `Vazirmatn-Regular.ttf` and `Vazirmatn-Bold.ttf` discovery and real PDF rendering inside Linux container
- [ ] Build/deploy `abr-energy-frontend` on Linux Node environment
