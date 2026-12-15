# Phase 30 — Nginx, Systemd & Logrotate Configuration

## 1. Nginx (`deploy/nginx/abarenergy.conf`)
- **HTTP (Port 80):** Serves `/.well-known/acme-challenge/` for Certbot and `301` redirects all other traffic to `https://abarenergy.com$request_uri`.
- **HTTPS (Port 443):**
  - `server_name abarenergy.com www.abarenergy.com;`
  - Redirects `www.abarenergy.com` -> `301 https://abarenergy.com$request_uri`.
  - Security headers: `Strict-Transport-Security`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`.
  - `client_max_body_size 25M;` (supports media/product uploads).
  - **Static & Media:**
    - `/static/` -> `/opt/abarenergy/AbrEnergy/staticfiles/` (`expires 30d`, `immutable`).
    - `/media/` -> `/opt/abarenergy/AbrEnergy/media/` (`expires 7d`).
  - **Private / Sensitive API & Admin Routes:**
    - `location ~ ^/api/v1/(auth|users|admin|notifications|calculator/history|calculator/pdf)/` and `location /admin/` enforce `proxy_no_cache 1`, `proxy_cache_bypass 1`, and `Cache-Control: no-store, no-cache, must-revalidate, private`.
  - **General `/api/`:** Proxies to `127.0.0.1:8000` with `proxy_read_timeout 120s`, `Host`, `X-Real-IP`, `X-Forwarded-For`, `X-Forwarded-Proto`, and `proxy_no_cache 1`.
  - **Frontend `/_next/static/` & `/`:** Proxies to `127.0.0.1:3000`.

## 2. Systemd Services
- `deploy/systemd/abarenergy-backend.service`:
  - Runs as `User=abarenergy`, `Group=www-data` in `/opt/abarenergy/AbrEnergy`.
  - Loads `/opt/abarenergy/AbrEnergy/.env`.
  - Starts Gunicorn on `127.0.0.1:8000` (`--workers 2 --threads 2 --timeout 120`).
  - `After=network.target postgresql.service redis-server.service`.
- `deploy/systemd/abarenergy-frontend.service`:
  - Runs as `User=abarenergy`, `Group=www-data` in `/opt/abarenergy/abr-energy-frontend`.
  - Loads `/opt/abarenergy/abr-energy-frontend/.env.production`.
  - Starts `npm run start -- -p 3000 -H 127.0.0.1` with `NODE_OPTIONS=--max-old-space-size=512`.

## 3. Logrotate (`deploy/logrotate/abarenergy`)
- Rotates `/var/log/abarenergy/*.log` daily, keeps 14 days, compresses old logs, and uses `copytruncate`.
