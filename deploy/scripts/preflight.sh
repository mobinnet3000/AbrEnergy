#!/usr/bin/env bash
# ==============================================================================
# AbarEnergy VPS Deployment Preflight Check Script
# Run on the Ubuntu 24.04 VPS before starting or restarting production services.
# Usage: bash /opt/abarenergy/deploy/scripts/preflight.sh
# ==============================================================================
set -euo pipefail

APP_ROOT="/opt/abarenergy"
BACKEND_DIR="$APP_ROOT/AbrEnergy"
FRONTEND_DIR="$APP_ROOT/abr-energy-frontend"
VENV_DIR="$APP_ROOT/venv"
PASS=0
WARN=0
FAIL=0

ok()   { echo "[PASS] $1"; PASS=$((PASS+1)); }
warn() { echo "[WARN] $1"; WARN=$((WARN+1)); }
fail() { echo "[FAIL] $1"; FAIL=$((FAIL+1)); }

echo "=== AbarEnergy Production Preflight Check ==="

# 1. OS & Resources
if grep -q "24.04" /etc/os-release 2>/dev/null; then
  ok "Ubuntu 24.04 LTS detected"
else
  warn "OS is not Ubuntu 24.04 LTS (check /etc/os-release)"
fi

TOTAL_MEM_MB=$(free -m | awk '/^Mem:/{print $2}')
SWAP_MB=$(free -m | awk '/^Swap:/{print $2}')
if [[ "$TOTAL_MEM_MB" -ge 1800 ]]; then
  ok "RAM: ${TOTAL_MEM_MB} MB (Swap: ${SWAP_MB} MB)"
else
  warn "RAM is ${TOTAL_MEM_MB} MB (< 1800 MB). Ensure at least 2 GB swap is enabled for Next.js build."
fi

FREE_DISK_GB=$(df -BG "$APP_ROOT" 2>/dev/null | awk 'NR==2{gsub("G","",$4); print $4}' || df -BG / | awk 'NR==2{gsub("G","",$4); print $4}')
if [[ "${FREE_DISK_GB:-0}" -ge 5 ]]; then
  ok "Free disk space: ${FREE_DISK_GB} GB"
else
  fail "Low disk space: ${FREE_DISK_GB:-0} GB (< 5 GB)"
fi

# 2. Runtimes & Services
if command -v python3 >/dev/null 2>&1; then
  ok "Python3: $(python3 --version)"
else
  fail "python3 not installed"
fi

if command -v node >/dev/null 2>&1; then
  NODE_MAJOR=$(node -v | sed 's/v//' | cut -d. -f1)
  if [[ "$NODE_MAJOR" -ge 20 ]]; then
    ok "Node.js: $(node -v)"
  else
    fail "Node.js $(node -v) is too old (require >= 20 LTS)"
  fi
else
  fail "node not installed"
fi

for svc in postgresql redis-server nginx; do
  if systemctl is-active --quiet "$svc"; then
    ok "Service $svc is active"
  else
    fail "Service $svc is NOT active"
  fi
done

# 3. Environment files
if [[ -f "$BACKEND_DIR/.env" ]]; then
  ok "Backend .env exists"
  if grep -q "^SECRET_KEY=CHANGE_ME" "$BACKEND_DIR/.env" || grep -q "^SECRET_KEY=insecure-dev-key" "$BACKEND_DIR/.env"; then
    fail "Backend SECRET_KEY is still a placeholder!"
  else
    ok "Backend SECRET_KEY is customized"
  fi
  if grep -q "^DEBUG=False" "$BACKEND_DIR/.env"; then
    ok "Backend DEBUG=False"
  else
    fail "Backend DEBUG is not set to False"
  fi
  if grep -q "abarenergy.com" "$BACKEND_DIR/.env"; then
    ok "Backend .env references abarenergy.com"
  else
    fail "Backend .env missing abarenergy.com"
  fi
else
  fail "Missing $BACKEND_DIR/.env"
fi

if [[ -f "$FRONTEND_DIR/.env.production" ]]; then
  ok "Frontend .env.production exists"
  if grep -q "NEXT_PUBLIC_SITE_URL=https://abarenergy.com" "$FRONTEND_DIR/.env.production" && \
     grep -q "NEXT_PUBLIC_API_URL=https://abarenergy.com/api/v1" "$FRONTEND_DIR/.env.production"; then
    ok "Frontend .env.production configured for https://abarenergy.com"
  else
    fail "Frontend .env.production URLs do not match https://abarenergy.com"
  fi
else
  fail "Missing $FRONTEND_DIR/.env.production"
fi

# 4. Django deploy check
if [[ -x "$VENV_DIR/bin/python" ]]; then
  if (cd "$BACKEND_DIR" && "$VENV_DIR/bin/python" manage.py check --deploy --settings=config.settings.production >/dev/null 2>&1); then
    ok "Django manage.py check --deploy passed"
  else
    warn "Django manage.py check --deploy reported warnings/errors (run manually to inspect)"
  fi
else
  fail "Virtualenv python not found at $VENV_DIR/bin/python"
fi

# 5. Nginx syntax
if sudo nginx -t >/dev/null 2>&1; then
  ok "Nginx configuration syntax valid"
else
  fail "Nginx configuration test failed (run: sudo nginx -t)"
fi

echo "=== Summary: PASS=$PASS WARN=$WARN FAIL=$FAIL ==="
[[ "$FAIL" -eq 0 ]]
