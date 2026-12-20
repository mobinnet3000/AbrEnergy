#!/usr/bin/env bash
# ==============================================================================
# AbarEnergy VPS Deployment Preflight Check Script (Read-Only)
# Run on the Ubuntu 24.04 VPS before starting or restarting production services.
# Usage: bash /opt/abarenergy/deploy/scripts/preflight.sh
# ==============================================================================
set -euo pipefail

APP_ROOT="${APP_ROOT:-/opt/abarenergy}"
BACKEND_DIR="${BACKEND_DIR:-$APP_ROOT/AbrEnergy}"
FRONTEND_DIR="${FRONTEND_DIR:-$APP_ROOT/abr-energy-frontend}"
VENV_DIR="${VENV_DIR:-$APP_ROOT/venv}"
BACKUP_ROOT="${BACKUP_ROOT:-/var/backups/abarenergy}"
CURRENT_FE_LINK="${CURRENT_FE_LINK:-$APP_ROOT/current}"
PREVIOUS_FE_LINK="${PREVIOUS_FE_LINK:-$APP_ROOT/previous}"
CURRENT_BE_LINK="${CURRENT_BE_LINK:-$APP_ROOT/current-backend}"
PREVIOUS_BE_LINK="${PREVIOUS_BE_LINK:-$APP_ROOT/previous-backend}"
MANIFEST_SHA256_FILE="${MANIFEST_SHA256_FILE:-}"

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

TOTAL_MEM_MB=$(free -m 2>/dev/null | awk '/^Mem:/{print $2}' || echo 0)
SWAP_MB=$(free -m 2>/dev/null | awk '/^Swap:/{print $2}' || echo 0)
if [[ "${TOTAL_MEM_MB:-0}" -ge 1800 ]]; then
  ok "RAM: ${TOTAL_MEM_MB} MB (Swap: ${SWAP_MB} MB)"
else
  warn "RAM is ${TOTAL_MEM_MB:-0} MB (< 1800 MB). Ensure at least 2 GB swap is enabled for Next.js build."
fi

FREE_DISK_MB=$(df -Pm "$APP_ROOT" 2>/dev/null | awk 'NR==2{print $4}' || df -Pm / | awk 'NR==2{print $4}')
if [[ "${FREE_DISK_MB:-0}" -ge 5120 ]]; then
  ok "Free disk space at $APP_ROOT: ${FREE_DISK_MB} MB (>= 5120 MB)"
else
  fail "Low disk space at $APP_ROOT: ${FREE_DISK_MB:-0} MB (< 5120 MB)"
fi

if [[ -w "$APP_ROOT" ]]; then
  ok "APP_ROOT is writable by $(id -un): $APP_ROOT"
else
  warn "APP_ROOT is not directly writable by $(id -un): $APP_ROOT"
fi

# 2. Runtimes, Package Managers & Services
if command -v python3 >/dev/null 2>&1; then
  ok "Python3: $(python3 --version 2>&1)"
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

if command -v npm >/dev/null 2>&1; then
  ok "npm: $(npm -v)"
else
  fail "npm not installed"
fi

for svc in postgresql redis-server nginx; do
  if systemctl is-active --quiet "$svc" 2>/dev/null; then
    ok "Service $svc is active"
  else
    fail "Service $svc is NOT active"
  fi
done

# 3. Symlinks, Real Paths & Active/Previous Release Dependencies
for link_path in "$CURRENT_FE_LINK" "$PREVIOUS_FE_LINK" "$CURRENT_BE_LINK" "$PREVIOUS_BE_LINK"; do
  if [[ -L "$link_path" ]]; then
    resolved="$(readlink -f "$link_path" 2>/dev/null || echo '')"
    if [[ -n "$resolved" && -d "$resolved" ]]; then
      ok "Symlink $link_path -> $resolved"
    else
      fail "Broken symlink: $link_path"
    fi
  elif [[ -e "$link_path" ]]; then
    fail "Non-symlink exists at $link_path (must be symlink or absent before first deploy)"
  else
    warn "Symlink not yet created (expected before first immutable deploy): $link_path"
  fi
done

ACTIVE_FE_DIR="$FRONTEND_DIR"
if [[ -L "$CURRENT_FE_LINK" ]]; then
  ACTIVE_FE_DIR="$(readlink -f "$CURRENT_FE_LINK")"
fi
if [[ -f "$ACTIVE_FE_DIR/.next/BUILD_ID" && -d "$ACTIVE_FE_DIR/.next/static" && -d "$ACTIVE_FE_DIR/node_modules" ]]; then
  ok "Active/fallback Frontend build valid ($ACTIVE_FE_DIR, BUILD_ID=$(cat "$ACTIVE_FE_DIR/.next/BUILD_ID"))"
else
  fail "Active/fallback Frontend missing .next/BUILD_ID, .next/static, or node_modules at $ACTIVE_FE_DIR"
fi

if [[ -L "$PREVIOUS_FE_LINK" ]]; then
  PREV_FE_DIR="$(readlink -f "$PREVIOUS_FE_LINK")"
  if [[ -f "$PREV_FE_DIR/.next/BUILD_ID" && -d "$PREV_FE_DIR/.next/static" && -d "$PREV_FE_DIR/node_modules" ]]; then
    ok "Previous Frontend release dependencies intact ($PREV_FE_DIR)"
  else
    fail "Previous Frontend release incomplete at $PREV_FE_DIR"
  fi
fi

# 4. Environment files (presence & non-placeholder checks without printing secrets)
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

# 5. Python Virtualenv, Pip Dependencies, Django Check & Migration Plan
if [[ -x "$VENV_DIR/bin/python" ]]; then
  if "$VENV_DIR/bin/pip" check >/dev/null 2>&1; then
    ok "Python virtualenv pip check passed ($VENV_DIR)"
  else
    fail "Python virtualenv pip check failed ($VENV_DIR)"
  fi
  if (cd "$BACKEND_DIR" && "$VENV_DIR/bin/python" manage.py check --deploy --settings=config.settings.production >/dev/null 2>&1); then
    ok "Django manage.py check --deploy passed"
  else
    warn "Django manage.py check --deploy reported warnings/errors (run manually to inspect)"
  fi
  if (cd "$BACKEND_DIR" && "$VENV_DIR/bin/python" manage.py migrate --plan --settings=config.settings.production >/dev/null 2>&1); then
    ok "Django manage.py migrate --plan succeeded"
  else
    fail "Django manage.py migrate --plan failed"
  fi
else
  fail "Virtualenv python not found at $VENV_DIR/bin/python"
fi

# 6. Manifest SHA256 Verification (when provided)
if [[ -n "$MANIFEST_SHA256_FILE" ]]; then
  if [[ "$MANIFEST_SHA256_FILE" != /* ]]; then
    fail "MANIFEST_SHA256_FILE must be an absolute path (got: $MANIFEST_SHA256_FILE)"
  elif [[ -f "$MANIFEST_SHA256_FILE" ]]; then
    if (cd "$APP_ROOT" && sha256sum -c "$MANIFEST_SHA256_FILE" >/dev/null 2>&1); then
      ok "Manifest SHA256 verification passed ($MANIFEST_SHA256_FILE)"
    else
      fail "Manifest SHA256 verification failed ($MANIFEST_SHA256_FILE)"
    fi
  else
    fail "Manifest SHA256 file not found: $MANIFEST_SHA256_FILE"
  fi
else
  warn "MANIFEST_SHA256_FILE not set; skipping manifest checksum verification"
fi

# 7. Nginx & Systemd Unit Validation
if sudo -n nginx -t >/dev/null 2>&1 || nginx -t >/dev/null 2>&1; then
  ok "Nginx configuration syntax valid"
else
  warn "Nginx configuration test could not pass or requires sudo (run: sudo nginx -t)"
fi

for unit in /etc/systemd/system/abarenergy-backend.service /etc/systemd/system/abarenergy-frontend.service; do
  if [[ -f "$unit" ]]; then
    ok "Systemd unit exists: $unit"
  else
    warn "Systemd unit not yet installed: $unit"
  fi
done

# 8. Backup Status & Restore Space
if [[ -d "$BACKUP_ROOT/db" ]]; then
  LATEST_DUMP="$(ls -1t "$BACKUP_ROOT/db"/abrenv_*.dump 2>/dev/null | head -n1 || true)"
  if [[ -n "$LATEST_DUMP" ]]; then
    ok "Latest DB backup found: $LATEST_DUMP"
  else
    warn "No DB dump found in $BACKUP_ROOT/db (run backup.sh before deploying)"
  fi
  BACKUP_FREE_MB=$(df -Pm "$BACKUP_ROOT" 2>/dev/null | awk 'NR==2{print $4}' || echo 0)
  if [[ "${BACKUP_FREE_MB:-0}" -ge 2048 ]]; then
    ok "Backup partition free space: ${BACKUP_FREE_MB} MB (>= 2048 MB)"
  else
    fail "Low backup partition space: ${BACKUP_FREE_MB:-0} MB (< 2048 MB)"
  fi
else
  warn "Backup directory $BACKUP_ROOT/db not created yet"
fi

echo "=== Summary: PASS=$PASS WARN=$WARN FAIL=$FAIL ==="
[[ "$FAIL" -eq 0 ]]
