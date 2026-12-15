# Phase 30 — Low-Traffic Single-VPS Resource Requirements & Tuning

## 1. Architecture Summary (Single VPS, Cost-Conscious)
All services run natively on one Ubuntu 24.04 LTS VPS (`2.188.205.135`), without Docker overhead:
1. **Nginx** (TLS termination, static/media serving, reverse proxy)
2. **PostgreSQL 16** (local database on `127.0.0.1:5432`)
3. **Redis** (required by `config.settings.production` for shared DRF rate-limiting & public `site_config` cache)
4. **Django 5.2 + Gunicorn** (`127.0.0.1:8000`)
5. **Next.js 15 App Router** (`127.0.0.1:3000`)

*Note: Celery is NOT required for core site/calculator/PDF/Energy Card operation (PDF & PNG generation are synchronous). Do not run a Celery worker unless asynchronous bulk tasks are added later.*

## 2. Minimum & Recommended VPS Specifications
- **CPU:** 2 vCPU (minimum 1 vCPU, 2 vCPU recommended for `next build` and PDF/Pillow rendering)
- **RAM:** 2 GB RAM + 2 GB Swap (minimum) / **4 GB RAM + 2 GB Swap (recommended)**
  - PostgreSQL 16: ~150–250 MB
  - Redis: ~30–50 MB
  - Nginx: ~20–40 MB
  - Gunicorn (`--workers 2 --threads 2`): ~250–350 MB
  - Next.js runtime (`--max-old-space-size=512`): ~250–450 MB
  - **Steady-state RAM usage:** ~750 MB – 1.15 GB
  - **Peak during `npm run build`:** `next build` can peak at 1.2–1.6 GB RAM; a **2 GB swapfile** prevents OOM kills on a 2 GB RAM VPS.
- **Disk:** 25–40 GB SSD/NVMe (OS + packages ~4 GB, node_modules + venv ~1.5 GB, PostgreSQL + media + 30-day backups ~5–15 GB).

## 3. Resource-Tuned Production Settings
- **Gunicorn (`deploy/systemd/abarenergy-backend.service`):** `--workers 2 --threads 2 --timeout 120 --max-requests 1000 --max-requests-jitter 100` (prevents memory leaks from ReportLab/Pillow PDF/PNG rendering).
- **Next.js (`deploy/systemd/abarenergy-frontend.service`):** `NODE_OPTIONS=--max-old-space-size=512` at runtime; `NODE_OPTIONS=--max-old-space-size=1536` during `npm run build` in `deploy/scripts/deploy.sh`.
- **Log Rotation (`deploy/logrotate/abarenergy`):** Daily rotation, 14-day retention, `compress`, `copytruncate`.

## 4. Off-VPS Build Fallback (If VPS Has <= 1 GB RAM)
If `npm run build` fails due to RAM exhaustion even with 2 GB swap, build `.next` on a local Linux/CI machine with the exact `.env.production` (`NEXT_PUBLIC_SITE_URL=https://abarenergy.com`, `NEXT_PUBLIC_API_URL=https://abarenergy.com/api/v1`) and `rsync` `.next/` to `/opt/abarenergy/abr-energy-frontend/.next/`.
