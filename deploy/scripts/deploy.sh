#!/usr/bin/env bash
# ==============================================================================
# AbarEnergy Safe Production Deployment Script
# Usage:
#   ./deploy.sh              # Update code, install deps, collectstatic, build FE, restart
#   ./deploy.sh --migrate    # Same + run Django migrations (ONLY after DB backup & owner approval)
#
# Safety guarantees:
# - NEVER resets or drops the database
# - NEVER deletes media/ or .env files
# - NEVER runs migrations without explicit --migrate flag
# ==============================================================================
set -euo pipefail

APP_ROOT="/opt/abarenergy"
BACKEND_DIR="$APP_ROOT/AbrEnergy"
FRONTEND_DIR="$APP_ROOT/abr-energy-frontend"
VENV_DIR="$APP_ROOT/venv"
RUN_MIGRATIONS=false

for arg in "$@"; do
  case "$arg" in
    --migrate) RUN_MIGRATIONS=true ;;
    *) echo "Unknown argument: $arg"; exit 1 ;;
  esac
done

echo "[1/7] Checking environment files..."
if [[ ! -f "$BACKEND_DIR/.env" ]]; then
  echo "ERROR: Missing $BACKEND_DIR/.env"
  exit 1
fi
if [[ ! -f "$FRONTEND_DIR/.env.production" ]]; then
  echo "ERROR: Missing $FRONTEND_DIR/.env.production"
  exit 1
fi

echo "[2/7] Pulling latest code (fast-forward only)..."
cd "$APP_ROOT"
git pull --ff-only

echo "[3/7] Installing backend dependencies..."
"$VENV_DIR/bin/pip" install --upgrade pip
"$VENV_DIR/bin/pip" install -r "$BACKEND_DIR/requirements/production.txt"
"$VENV_DIR/bin/pip" check

echo "[4/7] Running Django deployment checks & collectstatic..."
cd "$BACKEND_DIR"
"$VENV_DIR/bin/python" manage.py check --deploy --settings=config.settings.production
if [[ "$RUN_MIGRATIONS" == true ]]; then
  echo "Running approved migrations..."
  "$VENV_DIR/bin/python" manage.py migrate --noinput --settings=config.settings.production
else
  echo "Skipping migrate (pass --migrate after DB backup & approval)."
fi
"$VENV_DIR/bin/python" manage.py collectstatic --noinput --settings=config.settings.production

echo "[5/7] Building frontend..."
cd "$FRONTEND_DIR"
npm ci --no-audit --no-fund
NODE_OPTIONS="--max-old-space-size=1536" npm run build

echo "[6/7] Restarting systemd services..."
sudo systemctl restart abarenergy-backend
sudo systemctl restart abarenergy-frontend
sudo nginx -t && sudo systemctl reload nginx

echo "[7/7] Verifying health endpoint..."
sleep 2
curl -fsS http://127.0.0.1:8000/api/v1/health/
echo ""
echo "Deployment completed successfully."
