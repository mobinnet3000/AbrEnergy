#!/usr/bin/env bash
# ==============================================================================
# AbarEnergy Automated Backup Script (PostgreSQL + Media + Env Metadata)
# Install in cron (root or abarenergy user):
#   0 3 * * * /opt/abarenergy/deploy/scripts/backup.sh >> /var/log/abarenergy/backup.log 2>&1
# ==============================================================================
set -euo pipefail

APP_ROOT="/opt/abarenergy"
BACKEND_DIR="$APP_ROOT/AbrEnergy"
BACKUP_ROOT="/var/backups/abarenergy"
DATE=$(date +%Y%m%d_%H%M%S)
KEEP_DAYS=30

mkdir -p "$BACKUP_ROOT/db" "$BACKUP_ROOT/media" "$BACKUP_ROOT/config"
chmod 700 "$BACKUP_ROOT"

# Load DB credentials from backend .env safely
set -a
# shellcheck disable=SC1091
source "$BACKEND_DIR/.env"
set +a

echo "[$DATE] Starting PostgreSQL backup..."
PGPASSWORD="${DB_PASSWORD}" pg_dump \
  -h "${DB_HOST:-127.0.0.1}" \
  -p "${DB_PORT:-5432}" \
  -U "${DB_USER}" \
  -Fc \
  "${DB_NAME}" > "$BACKUP_ROOT/db/abrenv_${DATE}.dump"
chmod 600 "$BACKUP_ROOT/db/abrenv_${DATE}.dump"

echo "[$DATE] Starting Media backup..."
tar -czf "$BACKUP_ROOT/media/media_${DATE}.tar.gz" -C "$BACKEND_DIR" media/
chmod 600 "$BACKUP_ROOT/media/media_${DATE}.tar.gz"

echo "[$DATE] Backing up Nginx & Systemd configs..."
tar -czf "$BACKUP_ROOT/config/sysconf_${DATE}.tar.gz" \
  /etc/nginx/sites-available/abarenergy \
  /etc/systemd/system/abarenergy-backend.service \
  /etc/systemd/system/abarenergy-frontend.service 2>/dev/null || true

echo "[$DATE] Pruning backups older than ${KEEP_DAYS} days..."
find "$BACKUP_ROOT/db" -name "abrenv_*.dump" -mtime +${KEEP_DAYS} -delete
find "$BACKUP_ROOT/media" -name "media_*.tar.gz" -mtime +${KEEP_DAYS} -delete
find "$BACKUP_ROOT/config" -name "sysconf_*.tar.gz" -mtime +${KEEP_DAYS} -delete

echo "[$DATE] Backup completed successfully."
