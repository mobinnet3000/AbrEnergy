# Phase 19.9 — Docker Development & Production Compatibility

## 1. Inspected Files
- `AbrEnergy/docker/Dockerfile` (Production)
- `AbrEnergy/docker/Dockerfile.dev` (Development)
- `AbrEnergy/docker-compose.yml`
- `AbrEnergy/docker-compose.prod.yml`
- `AbrEnergy/scripts/entrypoint.sh`
- `AbrEnergy/scripts/entrypoint.dev.sh`

## 2. Changes & Font Availability
1. **Bundled Vazirmatn Assets**:
   - `AbrEnergy/apps/calculator/fonts/Vazirmatn-Regular.ttf`, `Vazirmatn-Bold.ttf`, and `OFL.txt` are copied into `/app/apps/calculator/fonts/` via `COPY . .` in both `Dockerfile` and `Dockerfile.dev` (and bind-mounted in `docker-compose.yml`).
   - No `.dockerignore` excludes `.ttf` or `apps/calculator/fonts/`.
   - No runtime font downloads or network access are required.
2. **Fallback Font (`fonts-dejavu-core`)**:
   - `AbrEnergy/docker/Dockerfile` already installs `fonts-dejavu-core`.
   - `AbrEnergy/docker/Dockerfile.dev` was updated to also install `fonts-dejavu-core` so development containers have the same DejaVu Sans fallback as production.
3. **Python Dependencies**:
   - `Dockerfile` installs `requirements/production.txt` and `Dockerfile.dev` installs `requirements/dev.txt` (which includes `requirements/base.txt`); both now include `reportlab`, `arabic-reshaper`, `python-bidi`, and `jdatetime`.

## 3. Linux/Docker Execution Status
**Status: BLOCKED / NOT VERIFIED** — `docker` and `docker-compose` are not installed on this Windows host. See `remaining-blockers.md` for exact Linux/Docker verification commands.
