#!/usr/bin/env bash
# ==============================================================================
# AbarEnergy Automated Backup Script (PostgreSQL + Media + Backend + Frontend + Sysconf)
# Policy: NO automatic deletion/rotation of old backups (manual retention only).
# Install in root cron (NOT unprivileged abarenergy — /var/backups/abarenergy is root:root 700):
#   0 3 * * * /opt/abarenergy/deploy/scripts/backup.sh >> /var/log/abarenergy/backup.log 2>&1
# Manual execution on VPS:
#   sudo bash /opt/abarenergy/deploy/scripts/backup.sh
# ==============================================================================
set -euo pipefail
set +x
umask 077

APP_ROOT="${APP_ROOT:-/opt/abarenergy}"
BACKEND_DIR="${BACKEND_DIR:-$APP_ROOT/AbrEnergy}"
FRONTEND_SRC_DIR="${FRONTEND_SRC_DIR:-$APP_ROOT/abr-energy-frontend}"
CURRENT_FE_LINK="${CURRENT_FE_LINK:-$APP_ROOT/current}"
CURRENT_BE_LINK="${CURRENT_BE_LINK:-$APP_ROOT/current-backend}"
BACKUP_ROOT="${BACKUP_ROOT:-/var/backups/abarenergy}"
DATE="${BACKUP_DATE:-$(date +%Y%m%d_%H%M%S)}"
MIN_FREE_MB="${MIN_FREE_MB:-2048}"
REQUIRE_PG_RESTORE_CHECK="${REQUIRE_PG_RESTORE_CHECK:-true}"
REQUIRE_ROOT="${REQUIRE_ROOT:-false}"
BACKUP_LOCK_FILE="${BACKUP_LOCK_FILE:-$BACKUP_ROOT/.abarenergy-backup.lock}"
BACKUP_LOCK_DIR="${BACKUP_LOCK_FILE}.d"
BACKUP_LOCK_HELD_DIR=false

NGINX_SITE_CONF="${NGINX_SITE_CONF:-/etc/nginx/sites-available/abarenergy}"
NGINX_SEC_SNIPPET="${NGINX_SEC_SNIPPET:-/etc/nginx/snippets/abarenergy-security-headers.conf}"
SYSTEMD_BE_UNIT="${SYSTEMD_BE_UNIT:-/etc/systemd/system/abarenergy-backend.service}"
SYSTEMD_FE_UNIT="${SYSTEMD_FE_UNIT:-/etc/systemd/system/abarenergy-frontend.service}"
LOGROTATE_CONF="${LOGROTATE_CONF:-/etc/logrotate.d/abarenergy}"

if [[ "$REQUIRE_ROOT" == "true" && "$(id -u)" -ne 0 ]]; then
  echo "[$DATE] ERROR: root privileges required (REQUIRE_ROOT=true). Run: sudo bash $0" >&2
  exit 1
fi

# Preflight writeability check BEFORE mkdir/chmod so unprivileged users get a clear error
# instead of partial directories or permission errors mid-backup.
PROBE_PATH="$BACKUP_ROOT"
while [[ ! -e "$PROBE_PATH" && "$PROBE_PATH" != "/" ]]; do
  PROBE_PATH="$(dirname "$PROBE_PATH")"
done
if [[ ! -w "$PROBE_PATH" ]]; then
  echo "[$DATE] ERROR: Cannot write to $BACKUP_ROOT (checked: $PROBE_PATH) as user $(id -un). On VPS where /var/backups/abarenergy is root:root (700), run with sudo/root: sudo bash $0" >&2
  exit 1
fi

mkdir -p "$BACKUP_ROOT" 2>/dev/null || true
# Policy: NEVER alter permissions of existing $BACKUP_ROOT (e.g. /var/backups/abarenergy).
# Only set mode 700 on subdirectories newly created by this run.
for sub in db media backend frontend config; do
  if [[ ! -d "$BACKUP_ROOT/$sub" ]]; then
    mkdir -p "$BACKUP_ROOT/$sub"
    chmod 700 "$BACKUP_ROOT/$sub"
  fi
done

# Acquire exclusive lock so concurrent cron/pre-deploy runs can never race or overwrite artifacts.
acquire_backup_lock() {
  if command -v flock >/dev/null 2>&1; then
    if ! exec 9>"$BACKUP_LOCK_FILE"; then
      echo "[$DATE] ERROR: Unable to open backup lock file: $BACKUP_LOCK_FILE" >&2
      exit 1
    fi
    if ! flock -n 9; then
      echo "[$DATE] ERROR: Another backup is already in progress ($BACKUP_LOCK_FILE)." >&2
      exit 1
    fi
    return 0
  fi
  if mkdir "$BACKUP_LOCK_DIR" 2>/dev/null; then
    echo "$$" > "$BACKUP_LOCK_DIR/pid"
    BACKUP_LOCK_HELD_DIR=true
    return 0
  fi
  local existing_pid=""
  existing_pid="$(cat "$BACKUP_LOCK_DIR/pid" 2>/dev/null || true)"
  if [[ -n "$existing_pid" ]] && ! kill -0 "$existing_pid" 2>/dev/null; then
    echo "[$DATE] WARN: Removing stale backup lock ($BACKUP_LOCK_DIR, dead pid=$existing_pid)." >&2
    rm -rf "$BACKUP_LOCK_DIR"
    if mkdir "$BACKUP_LOCK_DIR" 2>/dev/null; then
      echo "$$" > "$BACKUP_LOCK_DIR/pid"
      BACKUP_LOCK_HELD_DIR=true
      return 0
    fi
  fi
  echo "[$DATE] ERROR: Another backup is already in progress ($BACKUP_LOCK_DIR, pid=${existing_pid:-unknown})." >&2
  exit 1
}

release_backup_lock() {
  if [[ "$BACKUP_LOCK_HELD_DIR" == true && -d "$BACKUP_LOCK_DIR" ]]; then
    rm -rf "$BACKUP_LOCK_DIR" 2>/dev/null || true
    BACKUP_LOCK_HELD_DIR=false
  fi
}

acquire_backup_lock

FREE_MB=$(df -Pm "$BACKUP_ROOT" 2>/dev/null | awk 'NR==2{print $4}')
if [[ -z "$FREE_MB" || ! "$FREE_MB" =~ ^[0-9]+$ || "$FREE_MB" -lt "$MIN_FREE_MB" ]]; then
  echo "[$DATE] ERROR: Insufficient disk space in $BACKUP_ROOT (${FREE_MB:-0}MB free, require >= ${MIN_FREE_MB}MB)" >&2
  release_backup_lock
  exit 1
fi

[[ -f "$BACKEND_DIR/.env" && -r "$BACKEND_DIR/.env" ]] || { echo "[$DATE] ERROR: Missing or unreadable $BACKEND_DIR/.env" >&2; release_backup_lock; exit 1; }

# Load ONLY required DB credentials from backend .env safely WITHOUT executing shell code (`source`).
load_db_env_safe() {
  local env_file="$1"
  local line key val first_ch last_ch
  while IFS= read -r line || [[ -n "$line" ]]; do
    line="${line%$'\r'}"
    # Skip blanks and comments
    [[ "$line" =~ ^[[:space:]]*$ || "$line" =~ ^[[:space:]]*# ]] && continue
    # Strip optional leading 'export '
    line="${line#export }"
    [[ "$line" == *=* ]] || continue
    key="${line%%=*}"
    val="${line#*=}"
    # Trim whitespace around key
    key="${key#"${key%%[![:space:]]*}"}"
    key="${key%"${key##*[![:space:]]}"}"
    case "$key" in
      DB_NAME|DB_USER|DB_PASSWORD|DB_HOST|DB_PORT) ;;
      *) continue ;;
    esac
    # Trim leading whitespace on value
    val="${val#"${val%%[![:space:]]*}"}"
    # Strip matching surrounding single or double quotes (preserving literal contents)
    if [[ "${#val}" -ge 1 && ( "${val:0:1}" == "'" || "${val:0:1}" == '"' ) ]]; then
      first_ch="${val:0:1}"
      if [[ "${#val}" -ge 2 ]]; then
        last_ch="${val: -1}"
        if [[ "$last_ch" == "$first_ch" ]]; then
          val="${val:1:${#val}-2}"
        fi
      fi
    else
      # Strip unquoted inline comment (preceded by whitespace) and trim trailing whitespace
      val="${val%%[[:space:]]#*}"
      val="${val%"${val##*[![:space:]]}"}"
    fi
    printf -v "$key" '%s' "$val"
  done < "$env_file"
}

DB_NAME=""
DB_USER=""
DB_PASSWORD=""
DB_HOST="${DB_HOST:-127.0.0.1}"
DB_PORT="${DB_PORT:-5432}"
load_db_env_safe "$BACKEND_DIR/.env"

: "${DB_NAME:?DB_NAME is not set in .env}"
: "${DB_USER:?DB_USER is not set in .env}"
: "${DB_PASSWORD:?DB_PASSWORD is not set in .env}"

DB_DUMP_TMP="$BACKUP_ROOT/db/abrenv_${DATE}.dump.tmp.$$"
DB_DUMP_FINAL="$BACKUP_ROOT/db/abrenv_${DATE}.dump"
MEDIA_TMP="$BACKUP_ROOT/media/media_${DATE}.tar.gz.tmp.$$"
MEDIA_FINAL="$BACKUP_ROOT/media/media_${DATE}.tar.gz"
BACKEND_TMP="$BACKUP_ROOT/backend/backend_${DATE}.tar.gz.tmp.$$"
BACKEND_FINAL="$BACKUP_ROOT/backend/backend_${DATE}.tar.gz"
FRONTEND_TMP="$BACKUP_ROOT/frontend/frontend_${DATE}.tar.gz.tmp.$$"
FRONTEND_FINAL="$BACKUP_ROOT/frontend/frontend_${DATE}.tar.gz"
SYSCONF_TMP="$BACKUP_ROOT/config/sysconf_${DATE}.tar.gz.tmp.$$"
SYSCONF_FINAL="$BACKUP_ROOT/config/sysconf_${DATE}.tar.gz"
CHECKSUMS_TMP="$BACKUP_ROOT/config/backup_${DATE}.sha256.tmp.$$"
CHECKSUMS_FINAL="$BACKUP_ROOT/config/backup_${DATE}.sha256"

# Policy: NEVER overwrite or delete existing backup artifacts.
for target_file in "$DB_DUMP_FINAL" "$MEDIA_FINAL" "$BACKEND_FINAL" "$FRONTEND_FINAL" "$SYSCONF_FINAL" "$CHECKSUMS_FINAL"; do
  if [[ -e "$target_file" ]]; then
    echo "[$DATE] ERROR: Backup target already exists (refusing to overwrite): $target_file" >&2
    release_backup_lock
    exit 1
  fi
done

STAGED_PAIRS=()
PROMOTED_FILES=()

cleanup_tmp() {
  local rc=$?
  set +e
  trap '' INT TERM HUP
  rm -f "$DB_DUMP_TMP" "$MEDIA_TMP" "$BACKEND_TMP" "$FRONTEND_TMP" "$SYSCONF_TMP" "$CHECKSUMS_TMP" 2>/dev/null || true
  if [[ "$rc" -ne 0 && "${#PROMOTED_FILES[@]}" -gt 0 ]]; then
    local pf
    for pf in "${PROMOTED_FILES[@]}"; do
      rm -f "$pf" 2>/dev/null || true
    done
  fi
  release_backup_lock
  return "$rc"
}

on_signal() {
  local sig="$1"
  local sig_exit=130
  case "$sig" in
    HUP) sig_exit=129 ;;
    INT) sig_exit=130 ;;
    TERM) sig_exit=143 ;;
  esac
  trap '' INT TERM HUP
  echo "[$DATE] ERROR: Backup interrupted by signal $sig; cleaning temporary files." >&2
  exit "$sig_exit"
}

trap cleanup_tmp EXIT
trap 'on_signal INT' INT
trap 'on_signal TERM' TERM
trap 'on_signal HUP' HUP

compute_sha256() {
  local f="$1"
  if command -v sha256sum >/dev/null 2>&1; then
    sha256sum "$f" | awk '{print $1}'
    return 0
  fi
  local py_bin="python3"
  if ! command -v "$py_bin" >/dev/null 2>&1; then
    py_bin="python"
  fi
  "$py_bin" -c 'import hashlib,sys; h=hashlib.sha256(); f=open(sys.argv[1],"rb"); [h.update(c) for c in iter(lambda:f.read(65536),b"")]; f.close(); print(h.hexdigest())' "$f"
}

stage_artifact() {
  local tmp_file="$1"
  local final_file="$2"
  local digest size_bytes
  chmod 600 "$tmp_file"
  digest="$(compute_sha256 "$tmp_file")"
  size_bytes="$(wc -c < "$tmp_file" | tr -d ' ')"
  printf '%s  %s\n' "$digest" "$final_file" >> "$CHECKSUMS_TMP"
  STAGED_PAIRS+=("${tmp_file}|${final_file}")
  echo "[$DATE] Staged & hashed artifact: path=$final_file bytes=$size_bytes sha256=$digest"
}

promote_all_artifacts() {
  # Mask signals during two-phase commit so a signal cannot interrupt between
  # mv -n and recording the destination in PROMOTED_FILES.
  local prev_int prev_term prev_hup
  prev_int="$(trap -p INT)"
  prev_term="$(trap -p TERM)"
  prev_hup="$(trap -p HUP)"
  trap '' INT TERM HUP
  local commit_rc=0
  local pair src dst
  for pair in "${STAGED_PAIRS[@]}"; do
    src="${pair%%|*}"
    dst="${pair#*|}"
    if [[ -e "$dst" ]]; then
      echo "[$DATE] ERROR: Refusing to overwrite existing backup artifact during commit: $dst" >&2
      commit_rc=1
      break
    fi
    if ! mv -n "$src" "$dst" || [[ ! -f "$dst" || -e "$src" ]]; then
      echo "[$DATE] ERROR: Atomic promotion failed for $dst" >&2
      commit_rc=1
      break
    fi
    chmod 600 "$dst" || true
    PROMOTED_FILES+=("$dst")
  done
  if [[ "$commit_rc" -eq 0 ]]; then
    if [[ -e "$CHECKSUMS_FINAL" ]]; then
      echo "[$DATE] ERROR: Refusing to overwrite existing checksums manifest: $CHECKSUMS_FINAL" >&2
      commit_rc=1
    else
      chmod 600 "$CHECKSUMS_TMP" || true
      if ! mv -n "$CHECKSUMS_TMP" "$CHECKSUMS_FINAL" || [[ ! -f "$CHECKSUMS_FINAL" || -e "$CHECKSUMS_TMP" ]]; then
        echo "[$DATE] ERROR: Atomic promotion failed for $CHECKSUMS_FINAL" >&2
        commit_rc=1
      else
        PROMOTED_FILES+=("$CHECKSUMS_FINAL")
        # Clear rollback list only after full commit succeeds
        PROMOTED_FILES=()
      fi
    fi
  fi
  eval "${prev_int:-trap - INT}"
  eval "${prev_term:-trap - TERM}"
  eval "${prev_hup:-trap - HUP}"
  return "$commit_rc"
}

verify_tar_gz() {
  local archive="$1"
  [[ -s "$archive" ]] || { echo "[$DATE] ERROR: Archive is empty: $archive" >&2; return 1; }
  tar -tzf "$archive" >/dev/null
}

: > "$CHECKSUMS_TMP"

echo "[$DATE] Starting PostgreSQL backup..."
PGPASSWORD="${DB_PASSWORD}" pg_dump \
  -h "${DB_HOST:-127.0.0.1}" \
  -p "${DB_PORT:-5432}" \
  -U "${DB_USER}" \
  -Fc \
  "${DB_NAME}" > "$DB_DUMP_TMP"
[[ -s "$DB_DUMP_TMP" ]] || { echo "[$DATE] ERROR: PostgreSQL dump is empty" >&2; exit 1; }

if command -v pg_restore >/dev/null 2>&1; then
  PG_TOC="$(pg_restore -l "$DB_DUMP_TMP")"
  if ! printf '%s\n' "$PG_TOC" | grep -vE '^[[:space:]]*;|^[[:space:]]*$' | grep -qE '\b(TABLE|TABLE DATA|INDEX|SEQUENCE|CONSTRAINT|TRIGGER|FUNCTION|TYPE|SCHEMA|VIEW|DATABASE)\b'; then
    echo "[$DATE] ERROR: pg_restore -l returned no valid database object entries (comments/empty only)" >&2
    exit 1
  fi
elif [[ "$REQUIRE_PG_RESTORE_CHECK" == "true" ]]; then
  echo "[$DATE] ERROR: pg_restore not found; cannot verify dump integrity." >&2
  exit 1
fi
stage_artifact "$DB_DUMP_TMP" "$DB_DUMP_FINAL"
echo "[$DATE] PostgreSQL backup verified (staged): $DB_DUMP_FINAL"

echo "[$DATE] Starting Media backup..."
if [[ -d "$BACKEND_DIR/media" ]]; then
  MEDIA_TAR_ERR="$(mktemp "${TMPDIR:-/tmp}/abarenergy-media-tar.XXXXXX")"
  set +e
  tar -czf "$MEDIA_TMP" -C "$BACKEND_DIR" media/ 2>"$MEDIA_TAR_ERR"
  MEDIA_TAR_RC=$?
  set -e
  if [[ "$MEDIA_TAR_RC" -eq 1 ]] && grep -qE 'file changed as we read it|file removed before we read it' "$MEDIA_TAR_ERR"; then
    echo "[$DATE] WARN: Live media file changed/removed during tar (exit 1); verifying archive integrity." >&2
    cat "$MEDIA_TAR_ERR" >&2 || true
  elif [[ "$MEDIA_TAR_RC" -ne 0 ]]; then
    cat "$MEDIA_TAR_ERR" >&2 || true
    rm -f "$MEDIA_TAR_ERR" 2>/dev/null || true
    exit "$MEDIA_TAR_RC"
  fi
  rm -f "$MEDIA_TAR_ERR" 2>/dev/null || true
  verify_tar_gz "$MEDIA_TMP"
  stage_artifact "$MEDIA_TMP" "$MEDIA_FINAL"
  echo "[$DATE] Media backup verified (staged): $MEDIA_FINAL"
else
  echo "[$DATE] WARN: $BACKEND_DIR/media directory not found; skipping media archive."
fi

echo "[$DATE] Starting Backend code backup (excluding .env* and media)..."
BACKEND_SRC="$BACKEND_DIR"
if [[ -L "$CURRENT_BE_LINK" ]]; then
  RESOLVED_BE="$(readlink -f "$CURRENT_BE_LINK" 2>/dev/null || true)"
  if [[ -n "$RESOLVED_BE" && -d "$RESOLVED_BE" ]]; then
    BACKEND_SRC="$RESOLVED_BE"
  fi
fi
if [[ -d "$BACKEND_SRC" ]]; then
  tar -czf "$BACKEND_TMP" \
    --exclude='.env' \
    --exclude='.env.*' \
    --exclude='media' \
    --exclude='staticfiles' \
    --exclude='.venv' \
    --exclude='venv' \
    --exclude='__pycache__' \
    --exclude='.pytest_cache' \
    --exclude='.git' \
    -C "$(dirname "$BACKEND_SRC")" "$(basename "$BACKEND_SRC")"
  verify_tar_gz "$BACKEND_TMP"
  stage_artifact "$BACKEND_TMP" "$BACKEND_FINAL"
  echo "[$DATE] Backend backup verified (staged): $BACKEND_FINAL"
else
  echo "[$DATE] WARN: Backend directory not found ($BACKEND_SRC); skipping backend archive."
fi

echo "[$DATE] Starting Frontend release backup (excluding node_modules and .env*)..."
FRONTEND_SRC="$FRONTEND_SRC_DIR"
if [[ -L "$CURRENT_FE_LINK" ]]; then
  RESOLVED_FE="$(readlink -f "$CURRENT_FE_LINK" 2>/dev/null || true)"
  if [[ -n "$RESOLVED_FE" && -d "$RESOLVED_FE" ]]; then
    FRONTEND_SRC="$RESOLVED_FE"
  fi
fi
if [[ -d "$FRONTEND_SRC" ]]; then
  tar -czf "$FRONTEND_TMP" \
    --exclude='node_modules' \
    --exclude='.env' \
    --exclude='.env.*' \
    --exclude='.git' \
    -C "$(dirname "$FRONTEND_SRC")" "$(basename "$FRONTEND_SRC")"
  verify_tar_gz "$FRONTEND_TMP"
  stage_artifact "$FRONTEND_TMP" "$FRONTEND_FINAL"
  echo "[$DATE] Frontend backup verified (staged): $FRONTEND_FINAL"
else
  echo "[$DATE] WARN: Frontend directory not found ($FRONTEND_SRC); skipping frontend archive."
fi

echo "[$DATE] Backing up Nginx, Systemd & Logrotate configs (without .env secrets)..."
SYSCONF_EXISTING=()
for cfg in "$NGINX_SITE_CONF" "$NGINX_SEC_SNIPPET" "$SYSTEMD_BE_UNIT" "$SYSTEMD_FE_UNIT" "$LOGROTATE_CONF"; do
  if [[ -f "$cfg" ]]; then
    SYSCONF_EXISTING+=("$cfg")
  else
    echo "[$DATE] WARN: Config file not found: $cfg"
  fi
done
if [[ "${#SYSCONF_EXISTING[@]}" -gt 0 ]]; then
  tar -czf "$SYSCONF_TMP" "${SYSCONF_EXISTING[@]}"
  verify_tar_gz "$SYSCONF_TMP"
  stage_artifact "$SYSCONF_TMP" "$SYSCONF_FINAL"
  echo "[$DATE] Sysconf backup verified (staged, ${#SYSCONF_EXISTING[@]} files): $SYSCONF_FINAL"
else
  echo "[$DATE] WARN: No system config files found to archive."
fi

echo "[$DATE] Committing all verified backup artifacts & checksums manifest..."
promote_all_artifacts
echo "[$DATE] Backup checksums manifest saved: $CHECKSUMS_FINAL"

echo "[$DATE] Backup completed successfully (automatic deletion/rotation is disabled)."
