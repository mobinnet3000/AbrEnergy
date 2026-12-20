#!/usr/bin/env bash
# ==============================================================================
# AbarEnergy Immutable-Release Production Deployment Script (Backend + Frontend)
#
# Builds each release in an isolated /opt/abarenergy/releases/<release-id>/{backend,frontend}
# directory with immutable per-requirements-hash virtualenvs, validates artifacts
# before atomic symlink switch, and preserves previous/{frontend,backend} for rollback.
#
# Usage:
#   ./deploy.sh                  # Full deploy (no DB migrations, no Vitest on prod)
#   ./deploy.sh --migrate        # Full deploy + approved Django migrations
#   ./deploy.sh --with-tests     # Also run Vitest on server (normally run in CI/dev)
#   ./deploy.sh --rollback       # Rollback current + current-backend to previous
#   ./deploy.sh --dry-run        # Read-only preflight + planned steps only
# ==============================================================================
set -euo pipefail
set +x

SCRIPT_SELF_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
APP_ROOT="${APP_ROOT:-/opt/abarenergy}"
BACKEND_DIR="${BACKEND_DIR:-$APP_ROOT/AbrEnergy}"
FRONTEND_SRC_DIR="${FRONTEND_SRC_DIR:-$APP_ROOT/abr-energy-frontend}"
SNAPSHOT_SRC_DIR="${SNAPSHOT_SRC_DIR:-}"
ALLOW_INPLACE_SOURCE="${ALLOW_INPLACE_SOURCE:-false}"
if [[ -n "$SNAPSHOT_SRC_DIR" ]]; then
  SRC_BACKEND_DIR="${SNAPSHOT_BACKEND_DIR:-$SNAPSHOT_SRC_DIR/AbrEnergy}"
  SRC_FRONTEND_DIR="${SNAPSHOT_FRONTEND_DIR:-$SNAPSHOT_SRC_DIR/abr-energy-frontend}"
  SRC_DEPLOY_DIR="${SNAPSHOT_DEPLOY_DIR:-$SNAPSHOT_SRC_DIR/deploy}"
else
  SRC_BACKEND_DIR="${SNAPSHOT_BACKEND_DIR:-$BACKEND_DIR}"
  SRC_FRONTEND_DIR="${SNAPSHOT_FRONTEND_DIR:-$FRONTEND_SRC_DIR}"
  SRC_DEPLOY_DIR="${SNAPSHOT_DEPLOY_DIR:-$APP_ROOT/deploy}"
fi
RELEASES_DIR="${RELEASES_DIR:-$APP_ROOT/releases}"
VENVS_DIR="${VENVS_DIR:-$APP_ROOT/venvs}"
CURRENT_LINK="${CURRENT_LINK:-$APP_ROOT/current}"
PREVIOUS_LINK="${PREVIOUS_LINK:-$APP_ROOT/previous}"
CURRENT_BE_LINK="${CURRENT_BE_LINK:-$APP_ROOT/current-backend}"
PREVIOUS_BE_LINK="${PREVIOUS_BE_LINK:-$APP_ROOT/previous-backend}"
VENV_DIR="${VENV_DIR:-$APP_ROOT/venv}"
LOCK_FILE="${LOCK_FILE:-/var/log/abarenergy/abarenergy-deploy.lock}"
LOG_FILE="${LOG_FILE:-/var/log/abarenergy/deploy.log}"
KEEP_RELEASES="${KEEP_RELEASES:-5}"
MIN_FREE_MB="${MIN_FREE_MB:-2048}"
BACKEND_HEALTH_URL="${BACKEND_HEALTH_URL:-http://127.0.0.1:8000/api/v1/health/}"
BACKEND_HEALTH_PROTO="${BACKEND_HEALTH_PROTO:-https}"
FRONTEND_HEALTH_URL="${FRONTEND_HEALTH_URL:-http://127.0.0.1:3000/fa}"
HEALTH_MAX_ATTEMPTS="${HEALTH_MAX_ATTEMPTS:-15}"
HEALTH_SLEEP_SECS="${HEALTH_SLEEP_SECS:-2}"
SMOKE_TEST_SCRIPT="${SMOKE_TEST_SCRIPT:-$SRC_DEPLOY_DIR/scripts/smoke-test.sh}"
BACKUP_SCRIPT="${BACKUP_SCRIPT:-$SRC_DEPLOY_DIR/scripts/backup.sh}"
VERIFY_MANIFEST_SCRIPT="${VERIFY_MANIFEST_SCRIPT:-}"
if [[ -z "$VERIFY_MANIFEST_SCRIPT" ]]; then
  if [[ -f "$SRC_DEPLOY_DIR/scripts/verify-manifest.py" ]]; then
    VERIFY_MANIFEST_SCRIPT="$SRC_DEPLOY_DIR/scripts/verify-manifest.py"
  else
    VERIFY_MANIFEST_SCRIPT="$SCRIPT_SELF_DIR/verify-manifest.py"
  fi
fi
SKIP_BACKUP="${SKIP_BACKUP:-false}"
MANIFEST_JSON_FILE="${MANIFEST_JSON_FILE:-}"
FULL_SNAPSHOT_MANIFEST_FILE="${FULL_SNAPSHOT_MANIFEST_FILE:-}"
MANIFEST_VERIFY_MODE="${MANIFEST_VERIFY_MODE:-auto}"
MANIFEST_SHA256_RAW_FILE="${MANIFEST_SHA256_RAW_FILE:-}"
MANIFEST_SHA256_LF_FILE="${MANIFEST_SHA256_LF_FILE:-}"
EXPECTED_BASE_COMMIT="${EXPECTED_BASE_COMMIT:-}"
MANIFEST_SHA256_FILE="${MANIFEST_SHA256_FILE:-}"
REQUIRE_MANIFEST="${REQUIRE_MANIFEST:-true}"
ALLOW_FRONTEND_ONLY_ROLLBACK="${ALLOW_FRONTEND_ONLY_ROLLBACK:-false}"
NGINX_SRC_DIR="${NGINX_SRC_DIR:-$SRC_DEPLOY_DIR/nginx}"
NGINX_SNIPPET_SRC="${NGINX_SNIPPET_SRC:-$NGINX_SRC_DIR/snippets/abarenergy-security-headers.conf}"
NGINX_SITE_SRC="${NGINX_SITE_SRC:-$NGINX_SRC_DIR/abarenergy.conf}"
NGINX_SNIPPET_DST="${NGINX_SNIPPET_DST:-/etc/nginx/snippets/abarenergy-security-headers.conf}"
NGINX_SITE_DST="${NGINX_SITE_DST:-/etc/nginx/sites-available/abarenergy}"
NGINX_SITE_ENABLED_LINK="${NGINX_SITE_ENABLED_LINK:-/etc/nginx/sites-enabled/abarenergy}"
SYNC_NGINX_CONFIG="${SYNC_NGINX_CONFIG:-auto}"
SYSTEMD_DIR="${SYSTEMD_DIR:-/etc/systemd/system}"
SYSTEMD_BE_UNIT_SRC="${SYSTEMD_BE_UNIT_SRC:-$SRC_DEPLOY_DIR/systemd/abarenergy-backend.service}"
SYSTEMD_FE_UNIT_SRC="${SYSTEMD_FE_UNIT_SRC:-$SRC_DEPLOY_DIR/systemd/abarenergy-frontend.service}"
SYNC_SYSTEMD_UNITS="${SYNC_SYSTEMD_UNITS:-auto}"
SKIP_GIT_CHECKS="${SKIP_GIT_CHECKS:-false}"
SKIP_BACKEND_STEPS="${SKIP_BACKEND_STEPS:-false}"

RUN_MIGRATIONS=false
RUN_TESTS=false
DO_ROLLBACK=false
DRY_RUN=false
ALLOW_DIRTY=false
NO_PULL=false

for arg in "$@"; do
  case "$arg" in
    --migrate) RUN_MIGRATIONS=true ;;
    --with-tests) RUN_TESTS=true ;;
    --rollback) DO_ROLLBACK=true ;;
    --dry-run) DRY_RUN=true ;;
    --allow-dirty) ALLOW_DIRTY=true ;;
    --no-pull) NO_PULL=true ;;
    *) echo "Unknown argument: $arg"; exit 1 ;;
  esac
done

SWITCHED=false
DEPLOY_COMPLETED=false
IN_ROLLBACK=false
ROLLBACK_ERRORS=()
SYSTEMD_UNITS_UPDATED=false
UNIT_BACKUP_DIR=""
NGINX_CONFIG_UPDATED=false
NGINX_RELOADED=false
NGINX_BACKUP_DIR=""
NGINX_LINK_CREATED=false
NEW_RELEASE_DIR=""
NEW_FE_RELEASE_DIR=""
NEW_BE_RELEASE_DIR=""
TMP_VENV_DIR=""
PREV_TARGET=""
PREV_BE_TARGET=""
LOCK_HELD_DIR=false
LOCK_DIR="${LOCK_FILE}.d"

log() {
  local ts
  ts="$(date '+%Y-%m-%d %H:%M:%S')"
  if [[ "$DRY_RUN" == true ]]; then
    echo "[$ts] $*"
  else
    echo "[$ts] $*" | tee -a "$LOG_FILE" 2>/dev/null || echo "[$ts] $*"
  fi
}

die() {
  log "ERROR: $*"
  exit 1
}

run_privileged() {
  if [[ "$(id -u)" -eq 0 ]]; then
    "$@"
  else
    sudo "$@"
  fi
}

check_sudo_credentials() {
  if [[ "$(id -u)" -eq 0 ]]; then
    return 0
  fi
  command -v sudo >/dev/null 2>&1 || die "sudo is required when not running as root."
  if sudo -n true 2>/dev/null; then
    return 0
  fi
  if [[ -t 0 ]]; then
    log "Refreshing sudo credentials before deployment..."
    sudo -v || die "Failed to acquire sudo credentials."
  else
    die "Non-interactive shell without cached sudo credentials. Run 'sudo -v' first."
  fi
}

check_disk_space() {
  local target_path="$1"
  local probe_path="$target_path"
  while [[ ! -e "$probe_path" && "$probe_path" != "/" ]]; do
    probe_path="$(dirname "$probe_path")"
  done
  local free_mb
  free_mb="$(df -Pm "$probe_path" 2>/dev/null | awk 'NR==2{print $4}')"
  if [[ -z "$free_mb" || ! "$free_mb" =~ ^[0-9]+$ ]]; then
    die "Unable to determine free disk space at $probe_path"
  fi
  if [[ "$free_mb" -lt "$MIN_FREE_MB" ]]; then
    die "Insufficient disk space at $probe_path: ${free_mb}MB free (require >= ${MIN_FREE_MB}MB)"
  fi
  log "Disk space check passed at $probe_path: ${free_mb}MB free (>= ${MIN_FREE_MB}MB)"
}

check_symlink_safe() {
  local link_path="$1"
  if [[ -e "$link_path" && ! -L "$link_path" ]]; then
    log "ERROR: Refusing to modify non-symlink path (real directory/file exists): $link_path"
    return 1
  fi
  return 0
}

ensure_symlink_safe() {
  local link_path="$1"
  check_symlink_safe "$link_path" || exit 1
}

record_rollback_error() {
  local msg="$1"
  ROLLBACK_ERRORS+=("$msg")
  log "[AUTO-ROLLBACK] ERROR: $msg"
}

atomic_symlink() {
  local target="$1"
  local link_path="$2"
  local tmp_link="${link_path}.tmp.$$"
  check_symlink_safe "$link_path" || return 1
  if ! ln -sfn "$target" "$tmp_link"; then
    log "ERROR: Failed to create temporary symlink $tmp_link -> $target"
    rm -f "$tmp_link" 2>/dev/null || true
    return 1
  fi
  if [[ "$(id -u)" -eq 0 ]] && id abarenergy >/dev/null 2>&1; then
    if ! chown -h abarenergy:www-data "$tmp_link"; then
      log "ERROR: Failed to chown temporary symlink $tmp_link"
      rm -f "$tmp_link" 2>/dev/null || true
      return 1
    fi
  fi
  if ! mv -Tf "$tmp_link" "$link_path"; then
    log "ERROR: Failed to atomically replace symlink $link_path -> $target"
    rm -f "$tmp_link" 2>/dev/null || true
    return 1
  fi
  return 0
}

set_release_ownership() {
  local target_dir="$1"
  if [[ "$(id -u)" -eq 0 ]]; then
    chown -R abarenergy:www-data "$target_dir"
  elif command -v sudo >/dev/null 2>&1; then
    sudo chown -R abarenergy:www-data "$target_dir"
  fi
}

find_python_bin() {
  if command -v python3 >/dev/null 2>&1 && python3 -c 'import sys' >/dev/null 2>&1; then
    echo "python3"
    return 0
  fi
  if command -v python >/dev/null 2>&1 && python -c 'import sys' >/dev/null 2>&1; then
    echo "python"
    return 0
  fi
  return 1
}

to_py_path() {
  local p="$1"
  if command -v cygpath >/dev/null 2>&1; then
    cygpath -w "$p"
  else
    printf '%s' "$p"
  fi
}

validate_snapshot_source_isolation() {
  if [[ -z "$SNAPSHOT_SRC_DIR" ]]; then
    return 0
  fi
  [[ "$SNAPSHOT_SRC_DIR" == /* ]] || { log "ERROR: SNAPSHOT_SRC_DIR must be an absolute path (got: $SNAPSHOT_SRC_DIR)"; return 1; }
  [[ -d "$SNAPSHOT_SRC_DIR" ]] || { log "ERROR: SNAPSHOT_SRC_DIR does not exist: $SNAPSHOT_SRC_DIR"; return 1; }
  [[ -d "$SRC_BACKEND_DIR" ]] || { log "ERROR: Snapshot backend dir missing: $SRC_BACKEND_DIR"; return 1; }
  [[ -d "$SRC_FRONTEND_DIR" ]] || { log "ERROR: Snapshot frontend dir missing: $SRC_FRONTEND_DIR"; return 1; }
  local app_real snap_real
  app_real="$(readlink -f "$APP_ROOT" 2>/dev/null || echo "$APP_ROOT")"
  snap_real="$(readlink -f "$SNAPSHOT_SRC_DIR" 2>/dev/null || echo "$SNAPSHOT_SRC_DIR")"
  app_real="${app_real%/}"
  snap_real="${snap_real%/}"
  if [[ "$snap_real" == "$app_real" && "$ALLOW_INPLACE_SOURCE" != "true" ]]; then
    log "ERROR: SNAPSHOT_SRC_DIR ($snap_real) must be separate from APP_ROOT ($app_real) to protect live production checkout (set ALLOW_INPLACE_SOURCE=true only if explicitly approved)."
    return 1
  fi
  return 0
}

verify_manifest_for_root() {
  local target_root="$1"
  local scope="${2:-all}"

  if [[ -n "$MANIFEST_JSON_FILE" ]]; then
    [[ "$MANIFEST_JSON_FILE" == /* ]] || { log "ERROR: MANIFEST_JSON_FILE must be an absolute path (got: $MANIFEST_JSON_FILE)"; return 1; }
    [[ -f "$MANIFEST_JSON_FILE" && -r "$MANIFEST_JSON_FILE" ]] || { log "ERROR: Manifest JSON file missing or unreadable: $MANIFEST_JSON_FILE"; return 1; }
    [[ -f "$VERIFY_MANIFEST_SCRIPT" && -r "$VERIFY_MANIFEST_SCRIPT" ]] || { log "ERROR: verify-manifest.py missing or unreadable: $VERIFY_MANIFEST_SCRIPT"; return 1; }
    local py_bin
    py_bin="$(find_python_bin)" || { log "ERROR: Python 3 is required to verify MANIFEST_JSON_FILE."; return 1; }

    local args=(
      --manifest "$(to_py_path "$MANIFEST_JSON_FILE")"
      --root "$(to_py_path "$target_root")"
      --scope "$scope"
      --mode "$MANIFEST_VERIFY_MODE"
    )
    if [[ -n "$EXPECTED_BASE_COMMIT" ]]; then
      args+=(--expected-base-commit "$EXPECTED_BASE_COMMIT")
    fi
    if [[ "$scope" == "all" ]]; then
      if [[ -n "$MANIFEST_SHA256_RAW_FILE" ]]; then
        [[ "$MANIFEST_SHA256_RAW_FILE" == /* && -f "$MANIFEST_SHA256_RAW_FILE" ]] || { log "ERROR: Invalid MANIFEST_SHA256_RAW_FILE: $MANIFEST_SHA256_RAW_FILE"; return 1; }
        args+=(--sha256-raw "$(to_py_path "$MANIFEST_SHA256_RAW_FILE")")
      fi
      if [[ -n "$MANIFEST_SHA256_LF_FILE" ]]; then
        [[ "$MANIFEST_SHA256_LF_FILE" == /* && -f "$MANIFEST_SHA256_LF_FILE" ]] || { log "ERROR: Invalid MANIFEST_SHA256_LF_FILE: $MANIFEST_SHA256_LF_FILE"; return 1; }
        args+=(--sha256-lf "$(to_py_path "$MANIFEST_SHA256_LF_FILE")")
      fi
      if [[ -n "$FULL_SNAPSHOT_MANIFEST_FILE" ]]; then
        [[ "$FULL_SNAPSHOT_MANIFEST_FILE" == /* && -f "$FULL_SNAPSHOT_MANIFEST_FILE" ]] || { log "ERROR: Invalid FULL_SNAPSHOT_MANIFEST_FILE: $FULL_SNAPSHOT_MANIFEST_FILE"; return 1; }
        args+=(--full-manifest "$(to_py_path "$FULL_SNAPSHOT_MANIFEST_FILE")" --check-extra)
      fi
    fi

    "$py_bin" "$(to_py_path "$VERIFY_MANIFEST_SCRIPT")" "${args[@]}" || {
      log "ERROR: Manifest JSON verification failed (scope=$scope, root=$target_root, mode=$MANIFEST_VERIFY_MODE)."
      return 1
    }
    return 0
  fi

  if [[ -n "$MANIFEST_SHA256_FILE" ]]; then
    if [[ "$scope" != "all" ]]; then
      # Legacy flat .sha256 file does not carry scope mapping metadata; only verified at scope=all
      return 0
    fi
    [[ "$MANIFEST_SHA256_FILE" == /* ]] || { log "ERROR: MANIFEST_SHA256_FILE must be an absolute path (got: $MANIFEST_SHA256_FILE)"; return 1; }
    [[ -f "$MANIFEST_SHA256_FILE" && -r "$MANIFEST_SHA256_FILE" ]] || { log "ERROR: Manifest SHA256 file missing or unreadable: $MANIFEST_SHA256_FILE"; return 1; }
    (cd "$target_root" && sha256sum -c "$MANIFEST_SHA256_FILE") || { log "ERROR: Manifest SHA256 verification failed at $target_root: $MANIFEST_SHA256_FILE"; return 1; }
    log "Legacy manifest SHA256 verification passed at $target_root: $MANIFEST_SHA256_FILE"
    return 0
  fi

  if [[ "$REQUIRE_MANIFEST" == "true" ]]; then
    log "ERROR: MANIFEST_JSON_FILE (or MANIFEST_SHA256_FILE) is required (REQUIRE_MANIFEST=true)."
    return 1
  fi

  log "WARN: No manifest file configured (REQUIRE_MANIFEST=false); skipping manifest verification."
  return 0
}

# Safe parser for frontend .env.production WITHOUT executing shell code (`source` / `eval`).
# Only exports allowlisted public build-time keys and never prints secret values.
load_frontend_env_safe() {
  local env_file="$1"
  local line key val first_ch last_ch
  local loaded_count=0
  local ignored_count=0
  while IFS= read -r line || [[ -n "$line" ]]; do
    line="${line%$'\r'}"
    [[ "$line" =~ ^[[:space:]]*$ || "$line" =~ ^[[:space:]]*# ]] && continue
    line="${line#export }"
    [[ "$line" == *=* ]] || continue
    key="${line%%=*}"
    val="${line#*=}"
    key="${key#"${key%%[![:space:]]*}"}"
    key="${key%"${key##*[![:space:]]}"}"
    if [[ ! "$key" =~ ^[A-Za-z_][A-Za-z0-9_]*$ ]]; then
      ignored_count=$((ignored_count + 1))
      continue
    fi
    case "$key" in
      NEXT_PUBLIC_*|SITE_URL|API_URL|INTERNAL_API_URL|NEXT_TELEMETRY_DISABLED|BACKEND_URL|APP_URL) ;;
      *)
        ignored_count=$((ignored_count + 1))
        continue
        ;;
    esac
    # Trim leading whitespace on value
    val="${val#"${val%%[![:space:]]*}"}"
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
    export "${key?}"
    loaded_count=$((loaded_count + 1))
  done < "$env_file"
  log "Safely loaded ${loaded_count} frontend build env key(s) from .env.production (ignored=${ignored_count}, no shell exec)."
}

is_json_status_ok() {
  local body="$1"
  local py_bin
  if py_bin="$(find_python_bin)"; then
    printf '%s' "$body" | "$py_bin" -c '
import json, sys
try:
    data = json.load(sys.stdin)
except Exception:
    sys.exit(1)
sys.exit(0 if isinstance(data, dict) and data.get("status") == "ok" else 1)
' >/dev/null 2>&1 && return 0
  fi
  if command -v jq >/dev/null 2>&1; then
    printf '%s' "$body" | jq -e 'type == "object" and .status == "ok"' >/dev/null 2>&1 && return 0
  fi
  return 1
}

compute_requirements_hash() {
  local req_file="$1"
  local req_dir py_bin
  req_dir="$(dirname "$req_file")"
  if [[ ! -f "$req_file" ]]; then
    echo "default"
    return 0
  fi
  if py_bin="$(find_python_bin)"; then
    "$py_bin" - "$req_file" <<'PY'
import hashlib, pathlib, re, sys

entry = pathlib.Path(sys.argv[1]).resolve()
base_dir = entry.parent.resolve()
seen = set()
files = []

include_re = re.compile(r'^(?:-r|--requirement|-c|--constraint)(?:=|\s+)(\S+)')

def visit(path: pathlib.Path):
    rp = path.resolve()
    if rp in seen or not rp.is_file():
        return
    seen.add(rp)
    files.append(rp)
    for raw_line in rp.read_text(encoding='utf-8', errors='replace').splitlines():
        line = raw_line.split('#', 1)[0].strip()
        if not line:
            continue
        m = include_re.match(line)
        if m:
            inc = m.group(1).strip('"\'')
            target = (rp.parent / inc).resolve()
            visit(target)

visit(entry)
h = hashlib.sha256()
for f in sorted(files, key=lambda p: str(p)):
    try:
        rel = f.relative_to(base_dir).as_posix()
    except ValueError:
        rel = f.name
    h.update(rel.encode('utf-8'))
    h.update(b'\0')
    h.update(f.read_bytes())
    h.update(b'\0')
print(h.hexdigest()[:16])
PY
    return 0
  fi
  # Fallback when python3 is unavailable: hash production.txt + base.txt + any -r targets
  local collected=("$req_file")
  if [[ -f "$req_dir/base.txt" && "$req_dir/base.txt" != "$req_file" ]]; then
    collected+=("$req_dir/base.txt")
  fi
  sha256sum "${collected[@]}" 2>/dev/null | sha256sum | awk '{print $1}' | cut -c1-16
}

extract_unit_directive() {
  local unit_file="$1"
  local key="$2"
  awk -v k="$key" '
    BEGIN { val=""; cont=0 }
    /^[[:space:]]*#/ || /^[[:space:]]*;/ { next }
    cont {
      line=$0
      sub(/^[[:space:]]+/, "", line)
      if (line ~ /\\$/) {
        sub(/[[:space:]]*\\$/, " ", line)
        val = val line
        next
      } else {
        val = val line
        print val
        exit
      }
    }
    index($0, k "=") == 1 {
      val = substr($0, length(k) + 2)
      sub(/^[[:space:]]+/, "", val)
      if (val ~ /\\$/) {
        sub(/[[:space:]]*\\$/, " ", val)
        cont = 1
        next
      } else {
        print val
        exit
      }
    }
  ' "$unit_file"
}

validate_systemd_unit_paths() {
  local unit_file="$1"
  local expected_wd="${2:-}"
  [[ -f "$unit_file" && -r "$unit_file" ]] || { log "ERROR: Unit file missing or unreadable: $unit_file"; return 1; }
  local wd exec_line exec_bin
  wd="$(extract_unit_directive "$unit_file" "WorkingDirectory")"
  exec_line="$(extract_unit_directive "$unit_file" "ExecStart")"
  [[ -n "$wd" ]] || { log "ERROR: Missing WorkingDirectory in $unit_file"; return 1; }
  [[ -d "$wd" ]] || { log "ERROR: WorkingDirectory does not exist: $wd (from $unit_file)"; return 1; }
  if [[ -n "$expected_wd" && "$wd" != "$expected_wd" ]]; then
    log "ERROR: Unit $unit_file WorkingDirectory='$wd' does not match expected '$expected_wd'"
    return 1
  fi
  [[ -n "$exec_line" ]] || { log "ERROR: Missing ExecStart in $unit_file"; return 1; }
  exec_bin="${exec_line%% *}"
  exec_bin="${exec_bin#-}"
  [[ -x "$exec_bin" ]] || { log "ERROR: ExecStart binary not executable: $exec_bin (from $unit_file)"; return 1; }
  return 0
}

backup_existing_systemd_units() {
  UNIT_BACKUP_DIR="$(mktemp -d "${TMPDIR:-/tmp}/abarenergy-units.XXXXXX")"
  for u in abarenergy-backend.service abarenergy-frontend.service; do
    if [[ -f "$SYSTEMD_DIR/$u" || -L "$SYSTEMD_DIR/$u" ]]; then
      run_privileged cp -a "$SYSTEMD_DIR/$u" "$UNIT_BACKUP_DIR/$u"
      echo "existed" > "$UNIT_BACKUP_DIR/$u.state"
    else
      echo "absent" > "$UNIT_BACKUP_DIR/$u.state"
    fi
  done
}

restore_systemd_units() {
  if [[ "$SYSTEMD_UNITS_UPDATED" != true || -z "$UNIT_BACKUP_DIR" || ! -d "$UNIT_BACKUP_DIR" ]]; then
    return 0
  fi
  log "[AUTO-ROLLBACK] Restoring previous systemd unit files..."
  local rc=0
  for u in abarenergy-backend.service abarenergy-frontend.service; do
    local st
    st="$(cat "$UNIT_BACKUP_DIR/$u.state" 2>/dev/null || echo '')"
    if [[ "$st" == "existed" && ( -f "$UNIT_BACKUP_DIR/$u" || -L "$UNIT_BACKUP_DIR/$u" ) ]]; then
      if ! run_privileged cp -a "$UNIT_BACKUP_DIR/$u" "$SYSTEMD_DIR/${u}.tmp.$$" || \
         ! run_privileged mv -f "$SYSTEMD_DIR/${u}.tmp.$$" "$SYSTEMD_DIR/$u"; then
        run_privileged rm -f "$SYSTEMD_DIR/${u}.tmp.$$" 2>/dev/null || true
        record_rollback_error "Failed to restore systemd unit $SYSTEMD_DIR/$u"
        rc=1
      fi
    elif [[ "$st" == "absent" ]]; then
      if ! run_privileged rm -f "$SYSTEMD_DIR/$u"; then
        record_rollback_error "Failed to remove newly added systemd unit $SYSTEMD_DIR/$u"
        rc=1
      fi
    fi
    run_privileged rm -f "$SYSTEMD_DIR/${u}.tmp.$$" 2>/dev/null || true
  done
  if ! run_privileged systemctl daemon-reload; then
    record_rollback_error "systemctl daemon-reload failed during systemd unit rollback"
    rc=1
  fi
  if [[ "$rc" -eq 0 ]]; then
    SYSTEMD_UNITS_UPDATED=false
  fi
  return "$rc"
}

sync_systemd_units_if_needed() {
  if [[ "$SYNC_SYSTEMD_UNITS" == "false" ]]; then
    log "Skipping systemd unit sync (SYNC_SYSTEMD_UNITS=false)."
    return 0
  fi
  if [[ ! -f "$SYSTEMD_BE_UNIT_SRC" || ! -f "$SYSTEMD_FE_UNIT_SRC" ]]; then
    if [[ "$SYNC_SYSTEMD_UNITS" == "true" ]]; then
      log "ERROR: Requested systemd unit sync, but source unit files are missing."
      return 1
    fi
    log "Systemd unit source files not found; skipping sync."
    return 0
  fi

  local need_be=false need_fe=false
  if ! cmp -s "$SYSTEMD_BE_UNIT_SRC" "$SYSTEMD_DIR/abarenergy-backend.service" 2>/dev/null; then
    need_be=true
  fi
  if ! cmp -s "$SYSTEMD_FE_UNIT_SRC" "$SYSTEMD_DIR/abarenergy-frontend.service" 2>/dev/null; then
    need_fe=true
  fi

  if [[ "$need_be" == false && "$need_fe" == false ]]; then
    log "Systemd units already match release configuration."
    return 0
  fi

  # Verify symlinks exist BEFORE validating/installing immutable units
  [[ -L "$CURRENT_BE_LINK" && -d "$CURRENT_BE_LINK" ]] || { log "ERROR: Refusing to install backend unit before $CURRENT_BE_LINK symlink exists."; return 1; }
  [[ -L "$CURRENT_LINK" && -d "$CURRENT_LINK" ]] || { log "ERROR: Refusing to install frontend unit before $CURRENT_LINK symlink exists."; return 1; }

  validate_systemd_unit_paths "$SYSTEMD_BE_UNIT_SRC" "$CURRENT_BE_LINK" || return 1
  validate_systemd_unit_paths "$SYSTEMD_FE_UNIT_SRC" "$CURRENT_LINK" || return 1

  backup_existing_systemd_units
  SYSTEMD_UNITS_UPDATED=true

  if [[ "$need_be" == true ]]; then
    log "Installing updated abarenergy-backend.service (pointing to $CURRENT_BE_LINK)..."
    run_privileged cp -a "$SYSTEMD_BE_UNIT_SRC" "$SYSTEMD_DIR/abarenergy-backend.service.tmp.$$" || return 1
    run_privileged mv -f "$SYSTEMD_DIR/abarenergy-backend.service.tmp.$$" "$SYSTEMD_DIR/abarenergy-backend.service" || return 1
  fi
  if [[ "$need_fe" == true ]]; then
    log "Installing updated abarenergy-frontend.service (pointing to $CURRENT_LINK)..."
    run_privileged cp -a "$SYSTEMD_FE_UNIT_SRC" "$SYSTEMD_DIR/abarenergy-frontend.service.tmp.$$" || return 1
    run_privileged mv -f "$SYSTEMD_DIR/abarenergy-frontend.service.tmp.$$" "$SYSTEMD_DIR/abarenergy-frontend.service" || return 1
  fi
  log "Running systemctl daemon-reload..."
  run_privileged systemctl daemon-reload || return 1
  return 0
}

backup_existing_nginx_configs() {
  NGINX_BACKUP_DIR="$(mktemp -d "${TMPDIR:-/tmp}/abarenergy-nginx.XXXXXX")"
  if [[ -e "$NGINX_SNIPPET_DST" || -L "$NGINX_SNIPPET_DST" ]]; then
    run_privileged cp -a "$NGINX_SNIPPET_DST" "$NGINX_BACKUP_DIR/snippet.bak"
    echo "existed" > "$NGINX_BACKUP_DIR/snippet.state"
  else
    echo "absent" > "$NGINX_BACKUP_DIR/snippet.state"
  fi
  if [[ -e "$NGINX_SITE_DST" || -L "$NGINX_SITE_DST" ]]; then
    run_privileged cp -a "$NGINX_SITE_DST" "$NGINX_BACKUP_DIR/site.bak"
    echo "existed" > "$NGINX_BACKUP_DIR/site.state"
  else
    echo "absent" > "$NGINX_BACKUP_DIR/site.state"
  fi
  NGINX_LINK_CREATED=false
}

restore_nginx_configs() {
  if [[ "$NGINX_CONFIG_UPDATED" != true || -z "$NGINX_BACKUP_DIR" || ! -d "$NGINX_BACKUP_DIR" ]]; then
    return 0
  fi
  log "[AUTO-ROLLBACK] Restoring previous Nginx configuration files..."
  local rc=0
  run_privileged rm -f "${NGINX_SNIPPET_DST}.tmp.$$" "${NGINX_SITE_DST}.tmp.$$" 2>/dev/null || true
  if [[ "$NGINX_LINK_CREATED" == true ]]; then
    if ! run_privileged rm -f "$NGINX_SITE_ENABLED_LINK"; then
      record_rollback_error "Failed to remove newly created symlink $NGINX_SITE_ENABLED_LINK"
      rc=1
    else
      NGINX_LINK_CREATED=false
    fi
  fi
  local st
  st="$(cat "$NGINX_BACKUP_DIR/snippet.state" 2>/dev/null || echo '')"
  if [[ "$st" == "existed" && ( -e "$NGINX_BACKUP_DIR/snippet.bak" || -L "$NGINX_BACKUP_DIR/snippet.bak" ) ]]; then
    if ! run_privileged cp -a "$NGINX_BACKUP_DIR/snippet.bak" "${NGINX_SNIPPET_DST}.tmp.$$" || \
       ! run_privileged mv -f "${NGINX_SNIPPET_DST}.tmp.$$" "$NGINX_SNIPPET_DST"; then
      run_privileged rm -f "${NGINX_SNIPPET_DST}.tmp.$$" 2>/dev/null || true
      record_rollback_error "Failed to restore Nginx snippet $NGINX_SNIPPET_DST"
      rc=1
    fi
  elif [[ "$st" == "absent" ]]; then
    if ! run_privileged rm -f "$NGINX_SNIPPET_DST"; then
      record_rollback_error "Failed to remove newly added Nginx snippet $NGINX_SNIPPET_DST"
      rc=1
    fi
  fi
  st="$(cat "$NGINX_BACKUP_DIR/site.state" 2>/dev/null || echo '')"
  if [[ "$st" == "existed" && ( -e "$NGINX_BACKUP_DIR/site.bak" || -L "$NGINX_BACKUP_DIR/site.bak" ) ]]; then
    if ! run_privileged cp -a "$NGINX_BACKUP_DIR/site.bak" "${NGINX_SITE_DST}.tmp.$$" || \
       ! run_privileged mv -f "${NGINX_SITE_DST}.tmp.$$" "$NGINX_SITE_DST"; then
      run_privileged rm -f "${NGINX_SITE_DST}.tmp.$$" 2>/dev/null || true
      record_rollback_error "Failed to restore Nginx site config $NGINX_SITE_DST"
      rc=1
    fi
  elif [[ "$st" == "absent" ]]; then
    if ! run_privileged rm -f "$NGINX_SITE_DST"; then
      record_rollback_error "Failed to remove newly added Nginx site config $NGINX_SITE_DST"
      rc=1
    fi
  fi
  if [[ "$NGINX_RELOADED" == true ]]; then
    if run_privileged nginx -t; then
      if ! run_privileged systemctl reload nginx; then
        record_rollback_error "Failed to reload Nginx after config restore"
        rc=1
      fi
    else
      record_rollback_error "nginx -t failed after restoring previous config; skipped reload"
      rc=1
    fi
  fi
  if [[ "$rc" -eq 0 ]]; then
    NGINX_CONFIG_UPDATED=false
  fi
  return "$rc"
}

sync_and_test_nginx_config() {
  if [[ "$SYNC_NGINX_CONFIG" == "false" ]]; then
    log "Skipping Nginx config sync (SYNC_NGINX_CONFIG=false); running nginx -t only."
    run_privileged nginx -t || return 1
    return 0
  fi
  if [[ ! -f "$NGINX_SNIPPET_SRC" || ! -f "$NGINX_SITE_SRC" ]]; then
    if [[ "$SYNC_NGINX_CONFIG" == "true" ]]; then
      log "ERROR: Requested Nginx config sync, but source files are missing ($NGINX_SNIPPET_SRC / $NGINX_SITE_SRC)."
      return 1
    fi
    log "Nginx config source files not found; skipping sync and validating existing config with nginx -t."
    run_privileged nginx -t || return 1
    return 0
  fi

  if ! grep -q "abarenergy-security-headers.conf" "$NGINX_SITE_SRC"; then
    log "ERROR: $NGINX_SITE_SRC does not include abarenergy-security-headers.conf"
    return 1
  fi

  local need_snippet=false need_site=false need_link=false
  if ! cmp -s "$NGINX_SNIPPET_SRC" "$NGINX_SNIPPET_DST" 2>/dev/null; then
    need_snippet=true
  fi
  if ! cmp -s "$NGINX_SITE_SRC" "$NGINX_SITE_DST" 2>/dev/null; then
    need_site=true
  fi
  if [[ ! -L "$NGINX_SITE_ENABLED_LINK" && ! -e "$NGINX_SITE_ENABLED_LINK" ]]; then
    need_link=true
  elif [[ -L "$NGINX_SITE_ENABLED_LINK" ]]; then
    local enabled_target expected_target
    enabled_target="$(readlink -f "$NGINX_SITE_ENABLED_LINK" 2>/dev/null || echo '')"
    expected_target="$(readlink -f "$NGINX_SITE_DST" 2>/dev/null || echo "$NGINX_SITE_DST")"
    if [[ "$enabled_target" != "$expected_target" ]]; then
      log "ERROR: $NGINX_SITE_ENABLED_LINK points to unexpected target '$enabled_target' (expected '$expected_target')."
      return 1
    fi
  else
    log "ERROR: $NGINX_SITE_ENABLED_LINK exists and is not a symlink to $NGINX_SITE_DST."
    return 1
  fi

  if [[ "$need_snippet" == false && "$need_site" == false && "$need_link" == false ]]; then
    log "Nginx snippet and site config already match release configuration."
    run_privileged nginx -t || return 1
    return 0
  fi

  run_privileged mkdir -p "$(dirname "$NGINX_SNIPPET_DST")" "$(dirname "$NGINX_SITE_DST")" "$(dirname "$NGINX_SITE_ENABLED_LINK")" || return 1
  backup_existing_nginx_configs
  NGINX_CONFIG_UPDATED=true

  # Install snippet FIRST so site config include always resolves
  if [[ "$need_snippet" == true ]]; then
    log "Installing security headers snippet: $NGINX_SNIPPET_DST"
    run_privileged cp -a "$NGINX_SNIPPET_SRC" "${NGINX_SNIPPET_DST}.tmp.$$" || { restore_nginx_configs; return 1; }
    run_privileged mv -f "${NGINX_SNIPPET_DST}.tmp.$$" "$NGINX_SNIPPET_DST" || { restore_nginx_configs; return 1; }
  fi
  if [[ "$need_site" == true ]]; then
    log "Installing Nginx site config: $NGINX_SITE_DST"
    run_privileged cp -a "$NGINX_SITE_SRC" "${NGINX_SITE_DST}.tmp.$$" || { restore_nginx_configs; return 1; }
    run_privileged mv -f "${NGINX_SITE_DST}.tmp.$$" "$NGINX_SITE_DST" || { restore_nginx_configs; return 1; }
  fi
  if [[ "$need_link" == true ]]; then
    # Set flag BEFORE ln -s so a signal between link creation and flag assignment still rolls it back.
    NGINX_LINK_CREATED=true
    if ! run_privileged ln -s "$NGINX_SITE_DST" "$NGINX_SITE_ENABLED_LINK"; then
      NGINX_LINK_CREATED=false
      restore_nginx_configs
      return 1
    fi
  fi

  log "Running nginx -t BEFORE any reload, migration, or symlink switch..."
  if ! run_privileged nginx -t; then
    log "ERROR: nginx -t failed! Restoring previous Nginx config without reloading."
    restore_nginx_configs
    return 1
  fi
  log "nginx -t passed with staged Nginx configuration."
  return 0
}

run_pre_deploy_backup() {
  if [[ "$SKIP_BACKUP" == "true" ]]; then
    log "WARN: Skipping pre-deploy backup (SKIP_BACKUP=true). Ensure a verified backup exists before production changes!"
    return 0
  fi
  [[ -f "$BACKUP_SCRIPT" && -r "$BACKUP_SCRIPT" ]] || die "Backup script missing or unreadable: $BACKUP_SCRIPT"
  log "Creating verified pre-deploy backup BEFORE any release/config/DB changes..."
  run_privileged bash "$BACKUP_SCRIPT" || die "Pre-deploy backup failed! Aborting with zero production changes."
  log "Pre-deploy backup completed and verified."
}

wait_for_health() {
  local label="$1"
  local url="$2"
  local mode_or_pattern="${3:-}"
  local max_attempts="${4:-$HEALTH_MAX_ATTEMPTS}"
  local sleep_secs="${5:-$HEALTH_SLEEP_SECS}"
  local extra_header="${6:-}"
  local attempt=1
  local raw="" http_code="" body=""
  local curl_args=(-sS --connect-timeout 3 --max-time 10 -w $'\n%{http_code}')
  if [[ -n "$extra_header" ]]; then
    curl_args+=(-H "$extra_header")
  fi

  while [[ "$attempt" -le "$max_attempts" ]]; do
    if raw="$(curl "${curl_args[@]}" "$url" 2>/dev/null)"; then
      http_code="${raw##*$'\n'}"
      body="${raw%$'\n'*}"
      if [[ "$http_code" == "200" ]]; then
        if [[ "$mode_or_pattern" == "json_ok" ]]; then
          if is_json_status_ok "$body"; then
            log "$label health check passed (HTTP 200, JSON status=ok, attempt $attempt/$max_attempts)"
            return 0
          fi
          log "$label returned HTTP 200 but invalid/non-ok JSON (attempt $attempt/$max_attempts)"
        elif [[ -z "$mode_or_pattern" ]] || printf '%s' "$body" | grep -q "$mode_or_pattern"; then
          log "$label health check passed (HTTP 200, attempt $attempt/$max_attempts)"
          return 0
        fi
      else
        log "$label returned HTTP ${http_code:-unknown} (expected 200, attempt $attempt/$max_attempts)"
      fi
    else
      log "$label request failed or timed out (attempt $attempt/$max_attempts)"
    fi
    if [[ "$attempt" -lt "$max_attempts" ]]; then
      log "$label not ready yet; retrying in ${sleep_secs}s..."
      sleep "$sleep_secs"
    fi
    attempt=$((attempt + 1))
  done

  return 1
}

acquire_lock() {
  mkdir -p "$(dirname "$LOCK_FILE")" 2>/dev/null || true
  if command -v flock >/dev/null 2>&1; then
    if ! exec 9>"$LOCK_FILE"; then
      die "Unable to open lock file $LOCK_FILE (check directory ownership/permissions; avoid sticky /var/lock under fs.protected_regular=2)."
    fi
    flock -n 9 || die "Another deployment is already in progress ($LOCK_FILE)."
    return 0
  fi
  if mkdir "$LOCK_DIR" 2>/dev/null; then
    echo "$$" > "$LOCK_DIR/pid"
    LOCK_HELD_DIR=true
    return 0
  fi
  local existing_pid=""
  existing_pid="$(cat "$LOCK_DIR/pid" 2>/dev/null || true)"
  if [[ -n "$existing_pid" ]] && ! kill -0 "$existing_pid" 2>/dev/null; then
    log "WARN: Removing stale deployment lock ($LOCK_DIR, dead pid=$existing_pid)."
    rm -rf "$LOCK_DIR"
    if mkdir "$LOCK_DIR" 2>/dev/null; then
      echo "$$" > "$LOCK_DIR/pid"
      LOCK_HELD_DIR=true
      return 0
    fi
  fi
  die "Another deployment is already in progress ($LOCK_DIR, pid=${existing_pid:-unknown})."
}

release_lock() {
  if [[ "$LOCK_HELD_DIR" == true && -d "$LOCK_DIR" ]]; then
    rm -rf "$LOCK_DIR" 2>/dev/null || true
    LOCK_HELD_DIR=false
  fi
}

cleanup_on_exit() {
  local exit_code=$?
  if [[ "$DRY_RUN" == true ]]; then
    return 0
  fi
  set +e
  trap '' INT TERM HUP
  rm -f "${CURRENT_LINK}.tmp.$$" "${PREVIOUS_LINK}.tmp.$$" "${CURRENT_BE_LINK}.tmp.$$" "${PREVIOUS_BE_LINK}.tmp.$$" \
        "${NGINX_SNIPPET_DST}.tmp.$$" "${NGINX_SITE_DST}.tmp.$$" \
        "$SYSTEMD_DIR/abarenergy-backend.service.tmp.$$" "$SYSTEMD_DIR/abarenergy-frontend.service.tmp.$$" 2>/dev/null || true
  if [[ -n "$TMP_VENV_DIR" && -d "$TMP_VENV_DIR" ]]; then
    log "Cleaning up incomplete temporary virtualenv: $TMP_VENV_DIR"
    rm -rf "$TMP_VENV_DIR" 2>/dev/null || true
    TMP_VENV_DIR=""
  fi
  if [[ "$SWITCHED" == false && -n "$NEW_RELEASE_DIR" && -d "$NEW_RELEASE_DIR" ]]; then
    local current_fe_real="" current_be_real=""
    if [[ -L "$CURRENT_LINK" ]]; then
      current_fe_real="$(readlink -f "$CURRENT_LINK" 2>/dev/null || true)"
    fi
    if [[ -L "$CURRENT_BE_LINK" ]]; then
      current_be_real="$(readlink -f "$CURRENT_BE_LINK" 2>/dev/null || true)"
    fi
    if [[ "$NEW_FE_RELEASE_DIR" != "$current_fe_real" && "$NEW_BE_RELEASE_DIR" != "$current_be_real" ]]; then
      log "Cleaning up incomplete release directory: $NEW_RELEASE_DIR"
      rm -rf "$NEW_RELEASE_DIR" 2>/dev/null || true
    fi
  fi
  # Always attempt to restore staged/updated Nginx configs on incomplete deploy,
  # even if IN_ROLLBACK=true (e.g., if rollback_after_switch aborted early).
  if [[ "$DEPLOY_COMPLETED" == false && "$NGINX_CONFIG_UPDATED" == true ]]; then
    restore_nginx_configs || log "[CLEANUP] CRITICAL: restore_nginx_configs failed during exit cleanup!"
  fi
  if [[ "$DEPLOY_COMPLETED" == false && "$SYSTEMD_UNITS_UPDATED" == true ]]; then
    restore_systemd_units || log "[CLEANUP] CRITICAL: restore_systemd_units failed during exit cleanup!"
  fi
  if [[ -n "$UNIT_BACKUP_DIR" && -d "$UNIT_BACKUP_DIR" ]]; then
    rm -rf "$UNIT_BACKUP_DIR" 2>/dev/null || true
  fi
  if [[ -n "$NGINX_BACKUP_DIR" && -d "$NGINX_BACKUP_DIR" ]]; then
    rm -rf "$NGINX_BACKUP_DIR" 2>/dev/null || true
  fi
  release_lock
  return "$exit_code"
}

rollback_after_switch() {
  local prev_fe_target="$1"
  local prev_be_target="$2"
  local reason="$3"

  # Make rollback non-interruptible and resilient to per-step failures.
  set +e
  trap - ERR
  trap '' INT TERM HUP
  IN_ROLLBACK=true
  ROLLBACK_ERRORS=()
  log "ERROR: Post-switch verification failed: $reason"

  restore_systemd_units || true

  if [[ -n "$prev_be_target" && -d "$prev_be_target" && -f "$prev_be_target/manage.py" ]]; then
    log "[AUTO-ROLLBACK] Reverting $CURRENT_BE_LINK -> $prev_be_target"
    if atomic_symlink "$prev_be_target" "$CURRENT_BE_LINK"; then
      if ! run_privileged systemctl restart abarenergy-backend; then
        record_rollback_error "Failed to restart abarenergy-backend during rollback"
      fi
      if wait_for_health "Backend (auto-rollback)" "$BACKEND_HEALTH_URL" "json_ok" "$HEALTH_MAX_ATTEMPTS" "$HEALTH_SLEEP_SECS" "X-Forwarded-Proto: $BACKEND_HEALTH_PROTO"; then
        log "[AUTO-ROLLBACK] Backend restored to $prev_be_target."
      else
        record_rollback_error "Backend health check still failing after rollback"
      fi
    else
      record_rollback_error "Failed to revert backend symlink $CURRENT_BE_LINK -> $prev_be_target"
    fi
  else
    log "[AUTO-ROLLBACK] No valid previous backend release available to restore."
    record_rollback_error "Previous backend release unavailable or invalid (${prev_be_target:-none})"
  fi

  if [[ -n "$prev_fe_target" && -d "$prev_fe_target" && -f "$prev_fe_target/.next/BUILD_ID" && -d "$prev_fe_target/.next/static" ]]; then
    log "[AUTO-ROLLBACK] Reverting $CURRENT_LINK -> $prev_fe_target"
    if atomic_symlink "$prev_fe_target" "$CURRENT_LINK"; then
      if ! run_privileged systemctl restart abarenergy-frontend; then
        record_rollback_error "Failed to restart abarenergy-frontend during rollback"
      fi
      if wait_for_health "Frontend (auto-rollback)" "$FRONTEND_HEALTH_URL" "" "$HEALTH_MAX_ATTEMPTS" "$HEALTH_SLEEP_SECS"; then
        log "[AUTO-ROLLBACK] Frontend restored to $prev_fe_target."
      else
        record_rollback_error "Frontend health check still failing after rollback"
      fi
    else
      record_rollback_error "Failed to revert frontend symlink $CURRENT_LINK -> $prev_fe_target"
    fi
  else
    log "[AUTO-ROLLBACK] No valid previous frontend release available to restore (first deployment or missing release)."
    record_rollback_error "Previous frontend release unavailable or invalid (${prev_fe_target:-none})"
  fi

  restore_nginx_configs || true

  if [[ "${#ROLLBACK_ERRORS[@]}" -gt 0 ]]; then
    log "[AUTO-ROLLBACK] ROLLBACK_INCOMPLETE (${#ROLLBACK_ERRORS[@]} error(s)) — MANUAL INTERVENTION REQUIRED:"
    local err_item
    for err_item in "${ROLLBACK_ERRORS[@]}"; do
      log "[AUTO-ROLLBACK]   - $err_item"
    done
  else
    log "[AUTO-ROLLBACK] Rollback completed cleanly (deployment still FAILED)."
  fi

  log "[AUTO-ROLLBACK] POLICY: Database migrations are NEVER auto-reverted and new DB data is preserved."
  exit 1
}

on_signal() {
  local sig="$1"
  local sig_exit=130
  case "$sig" in
    HUP) sig_exit=129 ;;
    INT) sig_exit=130 ;;
    TERM) sig_exit=143 ;;
  esac
  log "ERROR: Received signal $sig during deployment."
  if [[ "$IN_ROLLBACK" == true ]]; then
    log "WARN: Signal $sig received while rollback is already running; ignoring to finish rollback safely."
    return 0
  fi
  if [[ "$SWITCHED" == true && "$DEPLOY_COMPLETED" == false ]]; then
    rollback_after_switch "$PREV_TARGET" "$PREV_BE_TARGET" "Interrupted by signal $sig after symlink switch"
  fi
  exit "$sig_exit"
}

on_err() {
  local line_no="$1"
  if [[ "$SWITCHED" == true && "$DEPLOY_COMPLETED" == false && "$IN_ROLLBACK" == false ]]; then
    rollback_after_switch "$PREV_TARGET" "$PREV_BE_TARGET" "Unexpected error at line $line_no after symlink switch"
  fi
}

trap cleanup_on_exit EXIT
trap 'on_signal INT' INT
trap 'on_signal TERM' TERM
trap 'on_signal HUP' HUP
trap 'on_err $LINENO' ERR

if [[ "$DRY_RUN" != true ]]; then
  acquire_lock
fi

if [[ "$DO_ROLLBACK" == true ]]; then
  check_sudo_credentials
  log "[ROLLBACK] Checking previous release symlinks..."
  ensure_symlink_safe "$CURRENT_LINK"
  ensure_symlink_safe "$PREVIOUS_LINK"
  ensure_symlink_safe "$CURRENT_BE_LINK"
  ensure_symlink_safe "$PREVIOUS_BE_LINK"

  [[ -L "$PREVIOUS_LINK" ]] || die "No previous frontend release symlink found at $PREVIOUS_LINK"
  TARGET_FE_RELEASE="$(readlink -f "$PREVIOUS_LINK")"
  [[ -d "$TARGET_FE_RELEASE" ]] || die "Previous frontend release directory missing: $TARGET_FE_RELEASE"
  [[ -f "$TARGET_FE_RELEASE/.next/BUILD_ID" ]] || die "Previous frontend release invalid: $TARGET_FE_RELEASE/.next/BUILD_ID missing"
  [[ -d "$TARGET_FE_RELEASE/.next/static" ]] || die "Previous frontend release invalid: $TARGET_FE_RELEASE/.next/static missing"

  CURRENT_FE_TARGET=""
  if [[ -L "$CURRENT_LINK" ]]; then
    CURRENT_FE_TARGET="$(readlink -f "$CURRENT_LINK")"
  fi

  TARGET_BE_RELEASE=""
  CURRENT_BE_TARGET=""
  ROLLBACK_BE_SWITCHED=false
  if [[ -L "$PREVIOUS_BE_LINK" ]]; then
    TARGET_BE_RELEASE="$(readlink -f "$PREVIOUS_BE_LINK")"
    [[ -d "$TARGET_BE_RELEASE" && -f "$TARGET_BE_RELEASE/manage.py" ]] || die "Previous backend release invalid: $TARGET_BE_RELEASE"
    if [[ -L "$CURRENT_BE_LINK" ]]; then
      CURRENT_BE_TARGET="$(readlink -f "$CURRENT_BE_LINK")"
    fi
    if [[ -f "$SYSTEMD_DIR/abarenergy-backend.service" ]]; then
      validate_systemd_unit_paths "$SYSTEMD_DIR/abarenergy-backend.service" || die "Backend systemd unit paths invalid before rollback restart"
    fi
  elif [[ "$ALLOW_FRONTEND_ONLY_ROLLBACK" == "true" ]]; then
    log "[ROLLBACK] WARN: $PREVIOUS_BE_LINK not found; proceeding with frontend-only rollback (ALLOW_FRONTEND_ONLY_ROLLBACK=true)."
  else
    die "ROLLBACK_INCOMPLETE: $PREVIOUS_BE_LINK not found. Refusing to report success for partial frontend-only rollback (set ALLOW_FRONTEND_ONLY_ROLLBACK=true only if explicitly approved)."
  fi
  if [[ -f "$SYSTEMD_DIR/abarenergy-frontend.service" ]]; then
    validate_systemd_unit_paths "$SYSTEMD_DIR/abarenergy-frontend.service" || die "Frontend systemd unit paths invalid before rollback restart"
  fi

  revert_manual_be_on_fe_failure() {
    if [[ "$ROLLBACK_BE_SWITCHED" == true && -n "$CURRENT_BE_TARGET" && -d "$CURRENT_BE_TARGET" ]]; then
      log "[ROLLBACK] Reverting backend back to $CURRENT_BE_TARGET to avoid split-brain after FE rollback failure..."
      atomic_symlink "$CURRENT_BE_TARGET" "$CURRENT_BE_LINK" || log "[ROLLBACK] ERROR: Failed to revert $CURRENT_BE_LINK back to $CURRENT_BE_TARGET"
      run_privileged systemctl restart abarenergy-backend || log "[ROLLBACK] ERROR: Failed to restart abarenergy-backend during split-brain recovery"
    fi
  }

  if [[ -n "$TARGET_BE_RELEASE" ]]; then
    log "[ROLLBACK] Switching $CURRENT_BE_LINK -> $TARGET_BE_RELEASE"
    atomic_symlink "$TARGET_BE_RELEASE" "$CURRENT_BE_LINK" || die "Failed to switch $CURRENT_BE_LINK -> $TARGET_BE_RELEASE"
    ROLLBACK_BE_SWITCHED=true
    run_privileged systemctl restart abarenergy-backend || { revert_manual_be_on_fe_failure; die "Failed to restart abarenergy-backend during rollback"; }
    wait_for_health "Backend (rollback)" "$BACKEND_HEALTH_URL" "json_ok" "$HEALTH_MAX_ATTEMPTS" "$HEALTH_SLEEP_SECS" "X-Forwarded-Proto: $BACKEND_HEALTH_PROTO" || { revert_manual_be_on_fe_failure; die "Backend failed health check after rollback"; }
  fi

  log "[ROLLBACK] Switching $CURRENT_LINK -> $TARGET_FE_RELEASE"
  atomic_symlink "$TARGET_FE_RELEASE" "$CURRENT_LINK" || { revert_manual_be_on_fe_failure; die "Failed to switch $CURRENT_LINK -> $TARGET_FE_RELEASE"; }
  run_privileged systemctl restart abarenergy-frontend || { revert_manual_be_on_fe_failure; die "Failed to restart abarenergy-frontend during rollback"; }
  wait_for_health "Frontend (rollback)" "$FRONTEND_HEALTH_URL" "" "$HEALTH_MAX_ATTEMPTS" "$HEALTH_SLEEP_SECS" || { revert_manual_be_on_fe_failure; die "Frontend failed health check after rollback"; }

  # Rotate previous pointers ONLY after BOTH backend and frontend pass health checks.
  if [[ -n "$CURRENT_BE_TARGET" && "$CURRENT_BE_TARGET" != "$TARGET_BE_RELEASE" && -d "$CURRENT_BE_TARGET" ]]; then
    atomic_symlink "$CURRENT_BE_TARGET" "$PREVIOUS_BE_LINK" || die "Failed to update $PREVIOUS_BE_LINK -> $CURRENT_BE_TARGET"
  fi
  if [[ -n "$CURRENT_FE_TARGET" && "$CURRENT_FE_TARGET" != "$TARGET_FE_RELEASE" && -d "$CURRENT_FE_TARGET" ]]; then
    atomic_symlink "$CURRENT_FE_TARGET" "$PREVIOUS_LINK" || die "Failed to update $PREVIOUS_LINK -> $CURRENT_FE_TARGET"
  fi
  log "[ROLLBACK] NOTE: Manual --rollback reverts release symlinks only (Nginx/systemd unit files are NOT modified). Verify sysconf backup if config rollback is needed."
  log "[ROLLBACK] POLICY: Database migrations were NOT auto-reverted and new DB data was preserved."
  DEPLOY_COMPLETED=true
  log "[ROLLBACK] Completed successfully. Active FE: $TARGET_FE_RELEASE | Active BE: ${TARGET_BE_RELEASE:-unchanged}"
  exit 0
fi

log "[1/14] Preflight checks..."
for bin in git node npm python3 systemctl nginx curl; do
  command -v "$bin" >/dev/null 2>&1 || die "Required binary not found: $bin"
done
validate_snapshot_source_isolation || exit 1
VERIFY_TARGET_ROOT="${SNAPSHOT_SRC_DIR:-$APP_ROOT}"
[[ -f "$BACKEND_DIR/.env" ]] || die "Missing $BACKEND_DIR/.env"
[[ -f "$FRONTEND_SRC_DIR/.env.production" ]] || die "Missing $FRONTEND_SRC_DIR/.env.production"
[[ -d "$VENV_DIR" ]] || die "Missing Python virtualenv at $VENV_DIR"
ensure_symlink_safe "$CURRENT_LINK"
ensure_symlink_safe "$PREVIOUS_LINK"
ensure_symlink_safe "$CURRENT_BE_LINK"
ensure_symlink_safe "$PREVIOUS_BE_LINK"
check_disk_space "$RELEASES_DIR"

log "[1b/14] Validating manifest JSON / Raw+LF checksums BEFORE any backup, copy, venv, build, or mutation..."
verify_manifest_for_root "$VERIFY_TARGET_ROOT" "all" || die "Pre-flight manifest verification FAILED at $VERIFY_TARGET_ROOT! Aborting with zero changes."

if [[ "$DRY_RUN" == true ]]; then
  log "[DRY-RUN] Node=$(node -v) Python=$(python3 --version 2>&1)"
  log "[DRY-RUN] Source root: $VERIFY_TARGET_ROOT (APP_ROOT=$APP_ROOT)"
  if [[ ! -e "$CURRENT_LINK" && ! -L "$CURRENT_LINK" ]]; then
    log "[DRY-RUN] First frontend deployment detected ($CURRENT_LINK does not exist yet)."
    if [[ -f "$FRONTEND_SRC_DIR/.next/BUILD_ID" && -d "$FRONTEND_SRC_DIR/.next/static" && -d "$FRONTEND_SRC_DIR/node_modules" ]]; then
      log "[DRY-RUN] Fallback previous frontend release available at $FRONTEND_SRC_DIR (BUILD_ID=$(cat "$FRONTEND_SRC_DIR/.next/BUILD_ID"))."
    else
      log "[DRY-RUN] WARN: $FRONTEND_SRC_DIR has no complete .next/node_modules build for first-release fallback."
    fi
  else
    DRY_FE_ACTIVE="$(readlink -f "$CURRENT_LINK" 2>/dev/null || echo 'unknown')"
    log "[DRY-RUN] Active frontend release: $DRY_FE_ACTIVE (BUILD_ID=$(cat "$DRY_FE_ACTIVE/.next/BUILD_ID" 2>/dev/null || echo 'missing'))"
  fi
  if [[ ! -e "$CURRENT_BE_LINK" && ! -L "$CURRENT_BE_LINK" ]]; then
    log "[DRY-RUN] First backend deployment detected ($CURRENT_BE_LINK does not exist yet; fallback: $BACKEND_DIR)."
  else
    log "[DRY-RUN] Active backend release: $(readlink -f "$CURRENT_BE_LINK" 2>/dev/null || echo 'unknown')"
  fi
  if [[ "$SKIP_BACKEND_STEPS" != true && -x "$VENV_DIR/bin/python" ]]; then
    log "[DRY-RUN] Checking Django deploy checks and migration plan (read-only)..."
    (cd "$SRC_BACKEND_DIR" && "$VENV_DIR/bin/python" manage.py check --deploy --settings=config.settings.production) || log "[DRY-RUN] WARN: manage.py check --deploy reported warnings/errors."
    (cd "$SRC_BACKEND_DIR" && "$VENV_DIR/bin/python" manage.py migrate --plan --settings=config.settings.production) || log "[DRY-RUN] WARN: manage.py migrate --plan failed."
  fi
  if [[ "$SKIP_GIT_CHECKS" != true ]]; then
    cd "$APP_ROOT"
    DRY_BRANCH="$(git rev-parse --abbrev-ref HEAD 2>/dev/null || echo 'unknown')"
    log "[DRY-RUN] Git branch: $DRY_BRANCH"
    if [[ "$ALLOW_DIRTY" != true ]] && [[ -n "$(git status --porcelain 2>/dev/null)" ]]; then
      log "[DRY-RUN] WARN: Git working tree is dirty (--allow-dirty would be required)."
    fi
  fi
  if [[ "$(id -u)" -ne 0 ]] && ! sudo -n true 2>/dev/null; then
    log "[DRY-RUN] WARN: sudo credentials are not cached; run 'sudo -v' before real deployment."
  fi
  if [[ -f "$BACKUP_SCRIPT" && -r "$BACKUP_SCRIPT" ]]; then
    log "[DRY-RUN] Pre-deploy backup script ready: $BACKUP_SCRIPT"
  else
    log "[DRY-RUN] WARN: Pre-deploy backup script missing or unreadable: $BACKUP_SCRIPT"
  fi
  if [[ -f "$NGINX_SNIPPET_SRC" && -f "$NGINX_SITE_SRC" ]]; then
    log "[DRY-RUN] Nginx config sources ready (snippet-first): $NGINX_SNIPPET_SRC, $NGINX_SITE_SRC"
  else
    log "[DRY-RUN] WARN: Nginx config source files missing under $NGINX_SRC_DIR"
  fi
  if [[ -f "$SMOKE_TEST_SCRIPT" && -r "$SMOKE_TEST_SCRIPT" ]]; then
    log "[DRY-RUN] Smoke test script ready: $SMOKE_TEST_SCRIPT"
  else
    log "[DRY-RUN] WARN: Smoke test script missing or unreadable: $SMOKE_TEST_SCRIPT"
  fi
  log "[DRY-RUN] Read-only check complete. No files, locks, symlinks, or services were modified."
  exit 0
fi

check_sudo_credentials

log "[2/14] Running pre-deploy backup BEFORE any production changes..."
run_pre_deploy_backup

if [[ "$SKIP_GIT_CHECKS" != true ]]; then
  log "[3/14] Validating Git repository state..."
  cd "$APP_ROOT"
  CURRENT_BRANCH="$(git rev-parse --abbrev-ref HEAD)"
  [[ "$CURRENT_BRANCH" != "HEAD" ]] || die "Detached HEAD state is not allowed for deployment."
  if [[ "$ALLOW_DIRTY" != true ]] && [[ -n "$(git status --porcelain)" ]]; then
    die "Git working tree is dirty. Commit/stash changes or pass --allow-dirty."
  fi
  if [[ "$NO_PULL" == true ]]; then
    log "Skipping git pull (--no-pull); building release from current working tree."
  else
    git pull --ff-only
  fi
  SHORT_SHA="$(git rev-parse --short HEAD)"
else
  log "[3/14] Skipping Git checks (SKIP_GIT_CHECKS=true)."
  SHORT_SHA="local"
fi

RELEASE_ID="$(date '+%Y%m%d-%H%M%S')-${SHORT_SHA}"
NEW_RELEASE_DIR="$RELEASES_DIR/$RELEASE_ID"
NEW_BE_RELEASE_DIR="$NEW_RELEASE_DIR/backend"
NEW_FE_RELEASE_DIR="$NEW_RELEASE_DIR/frontend"
mkdir -p "$RELEASES_DIR" "$NEW_BE_RELEASE_DIR" "$NEW_FE_RELEASE_DIR"

if [[ "$SKIP_BACKEND_STEPS" != true ]]; then
  log "[3/14] Preparing immutable backend release from $SRC_BACKEND_DIR & virtualenv..."
  if command -v rsync >/dev/null 2>&1; then
    rsync -a \
      --exclude '.env' \
      --exclude '.env.*' \
      --exclude 'media' \
      --exclude 'staticfiles' \
      --exclude '.venv' \
      --exclude 'venv' \
      --exclude '__pycache__' \
      --exclude '.pytest_cache' \
      --exclude '.git' \
      "$SRC_BACKEND_DIR/" "$NEW_BE_RELEASE_DIR/"
  else
    cp -a "$SRC_BACKEND_DIR/." "$NEW_BE_RELEASE_DIR/"
    rm -rf "$NEW_BE_RELEASE_DIR"/.env* "$NEW_BE_RELEASE_DIR"/media "$NEW_BE_RELEASE_DIR"/staticfiles "$NEW_BE_RELEASE_DIR"/.venv "$NEW_BE_RELEASE_DIR"/venv "$NEW_BE_RELEASE_DIR"/__pycache__
  fi

  log "[3b/14] Re-verifying transferred backend release integrity..."
  verify_manifest_for_root "$NEW_BE_RELEASE_DIR" "backend" || die "Post-transfer backend release manifest verification FAILED!"

  REQ_FILE="$NEW_BE_RELEASE_DIR/requirements/production.txt"
  REQ_HASH="$(compute_requirements_hash "$REQ_FILE")"
  RELEASE_VENV="$VENVS_DIR/$REQ_HASH"
  if [[ ! -x "$RELEASE_VENV/bin/python" ]]; then
    log "Creating immutable virtualenv at $RELEASE_VENV via staging dir (requirements hash=$REQ_HASH)..."
    mkdir -p "$VENVS_DIR"
    TMP_VENV_DIR="${RELEASE_VENV}.tmp.$$"
    rm -rf "$TMP_VENV_DIR"
    python3 -m venv "$TMP_VENV_DIR"
    "$TMP_VENV_DIR/bin/pip" install --upgrade pip >/dev/null
    "$TMP_VENV_DIR/bin/pip" install -r "$REQ_FILE"
    "$TMP_VENV_DIR/bin/pip" check
    mv -T "$TMP_VENV_DIR" "$RELEASE_VENV"
    TMP_VENV_DIR=""
  else
    log "Reusing immutable virtualenv at $RELEASE_VENV (requirements hash=$REQ_HASH)."
    "$RELEASE_VENV/bin/pip" check
  fi

  ln -sfn "$RELEASE_VENV" "$NEW_BE_RELEASE_DIR/.venv"
  ln -sfn "$BACKEND_DIR/.env" "$NEW_BE_RELEASE_DIR/.env"
  mkdir -p "$BACKEND_DIR/media" "$BACKEND_DIR/staticfiles"
  ln -sfn "$BACKEND_DIR/media" "$NEW_BE_RELEASE_DIR/media"
  ln -sfn "$BACKEND_DIR/staticfiles" "$NEW_BE_RELEASE_DIR/staticfiles"

  # Never mutate $BACKEND_DIR/.venv when deploying from an isolated SNAPSHOT_SRC_DIR.
  if [[ -z "$SNAPSHOT_SRC_DIR" && ! -e "$BACKEND_DIR/.venv" && -d "$VENV_DIR" ]]; then
    ln -sfn "$VENV_DIR" "$BACKEND_DIR/.venv"
  fi

  log "[4/14] Reviewing backend migrations & running deploy checks..."
  cd "$NEW_BE_RELEASE_DIR"
  "$RELEASE_VENV/bin/python" manage.py check --deploy --settings=config.settings.production
  "$RELEASE_VENV/bin/python" manage.py migrate --plan --settings=config.settings.production || true
  if [[ "$RUN_MIGRATIONS" == true ]]; then
    log "Deferring approved migrations and collectstatic until after frontend build, release re-verification, and nginx -t (safe ordering)."
  else
    log "Deferring collectstatic until after frontend build, release re-verification, and nginx -t (safe ordering)."
    log "Skipping migrate (pass --migrate after reviewing migration plan & DB backup)."
  fi
else
  log "[3-4/14] Skipping backend pip/django steps (SKIP_BACKEND_STEPS=true)."
  cp -a "$SRC_BACKEND_DIR/." "$NEW_BE_RELEASE_DIR/" 2>/dev/null || true
  verify_manifest_for_root "$NEW_BE_RELEASE_DIR" "backend" || die "Post-transfer backend release manifest verification FAILED!"
fi

log "[5/14] Preparing isolated frontend release directory from $SRC_FRONTEND_DIR -> $NEW_FE_RELEASE_DIR"
if command -v rsync >/dev/null 2>&1; then
  rsync -a \
    --exclude '.next' \
    --exclude '.next-*' \
    --exclude 'node_modules' \
    --exclude '.env*' \
    --exclude 'test-results' \
    "$SRC_FRONTEND_DIR/" "$NEW_FE_RELEASE_DIR/"
else
  cp -a "$SRC_FRONTEND_DIR/." "$NEW_FE_RELEASE_DIR/"
  rm -rf "$NEW_FE_RELEASE_DIR"/.next "$NEW_FE_RELEASE_DIR"/.next-* "$NEW_FE_RELEASE_DIR"/node_modules "$NEW_FE_RELEASE_DIR"/.env*
fi

log "[5b/14] Re-verifying transferred frontend release integrity..."
verify_manifest_for_root "$NEW_FE_RELEASE_DIR" "frontend" || die "Post-transfer frontend release manifest verification FAILED!"

cd "$NEW_FE_RELEASE_DIR"
log "[6/14] Installing frontend dependencies (npm ci)..."
npm ci --no-audit --no-fund

log "[7/14] Running TypeScript validation..."
npm run typecheck

log "[8/14] Running ESLint validation..."
npm run lint

if [[ "$RUN_TESTS" == true ]]; then
  log "[9/14] Running frontend unit tests (--with-tests)..."
  npm test
else
  log "[9/14] Skipping Vitest on production (tests must pass in CI/dev; pass --with-tests to run)."
fi

log "[10/14] Building Next.js production bundle in isolated release..."
load_frontend_env_safe "$FRONTEND_SRC_DIR/.env.production"
NODE_OPTIONS="--max-old-space-size=1536" npm run build

log "[11/14] Validating build artifacts & re-verifying release integrity..."
[[ -f "$NEW_FE_RELEASE_DIR/.next/BUILD_ID" ]] || die "Missing .next/BUILD_ID in $NEW_FE_RELEASE_DIR"
[[ -d "$NEW_FE_RELEASE_DIR/.next/static" ]] || die "Missing .next/static in $NEW_FE_RELEASE_DIR"
verify_manifest_for_root "$NEW_BE_RELEASE_DIR" "backend" || die "Pre-cutover backend release manifest re-verification FAILED!"
verify_manifest_for_root "$NEW_FE_RELEASE_DIR" "frontend" || die "Pre-cutover frontend release manifest re-verification FAILED!"
NEW_BUILD_ID="$(cat "$NEW_FE_RELEASE_DIR/.next/BUILD_ID")"
log "Built release=$RELEASE_ID build_id=$NEW_BUILD_ID"

check_sudo_credentials
log "[11a/14] Staging Nginx config (snippet-first) & running nginx -t before collectstatic/migration/switch..."
sync_and_test_nginx_config || die "Nginx config staging or nginx -t failed! No reload, collectstatic, migration, or symlink switch occurred."

if [[ "$SKIP_BACKEND_STEPS" != true ]]; then
  log "[11b/14] Running collectstatic after frontend build, manifest verification, and nginx -t..."
  (cd "$NEW_BE_RELEASE_DIR" && "$RELEASE_VENV/bin/python" manage.py collectstatic --noinput --settings=config.settings.production)
fi

if [[ "$SKIP_BACKEND_STEPS" != true && "$RUN_MIGRATIONS" == true ]]; then
  log "[11c/14] Applying approved migrations after backup, build validation, manifest check, and nginx -t (before symlink switch)..."
  (cd "$NEW_BE_RELEASE_DIR" && "$RELEASE_VENV/bin/python" manage.py migrate --noinput --settings=config.settings.production)
fi

log "[12/14] Setting ownership (abarenergy:www-data) & activating backend + frontend atomically..."
check_sudo_credentials
set_release_ownership "$NEW_RELEASE_DIR"
ensure_symlink_safe "$CURRENT_LINK"
ensure_symlink_safe "$PREVIOUS_LINK"
ensure_symlink_safe "$CURRENT_BE_LINK"
ensure_symlink_safe "$PREVIOUS_BE_LINK"

# Capture previous release targets in memory ONLY. Do NOT mutate previous/previous-backend
# until after the new release passes health checks and smoke tests (prevents losing R1 on SIGTERM).
PREV_TARGET=""
if [[ -L "$CURRENT_LINK" ]]; then
  PREV_TARGET="$(readlink -f "$CURRENT_LINK")"
else
  log "First frontend deployment detected: creating initial $CURRENT_LINK symlink."
  if [[ -f "$FRONTEND_SRC_DIR/.next/BUILD_ID" && -d "$FRONTEND_SRC_DIR/.next/static" && -d "$FRONTEND_SRC_DIR/node_modules" ]]; then
    PREV_TARGET="$FRONTEND_SRC_DIR"
    log "Recorded original frontend ($FRONTEND_SRC_DIR) in memory for first-release rollback."
  fi
fi

PREV_BE_TARGET=""
if [[ -L "$CURRENT_BE_LINK" ]]; then
  PREV_BE_TARGET="$(readlink -f "$CURRENT_BE_LINK")"
else
  log "First backend deployment detected: creating initial $CURRENT_BE_LINK symlink."
  if [[ -f "$BACKEND_DIR/manage.py" ]]; then
    PREV_BE_TARGET="$BACKEND_DIR"
    log "Recorded original backend ($BACKEND_DIR) in memory for first-release rollback."
  fi
fi

# Set SWITCHED=true BEFORE mutating the first live symlink so a SIGTERM arriving
# between current-backend and current still triggers full rollback of both.
SWITCHED=true
if ! atomic_symlink "$NEW_BE_RELEASE_DIR" "$CURRENT_BE_LINK"; then
  rollback_after_switch "$PREV_TARGET" "$PREV_BE_TARGET" "Failed to switch $CURRENT_BE_LINK -> $NEW_BE_RELEASE_DIR"
fi
if ! atomic_symlink "$NEW_FE_RELEASE_DIR" "$CURRENT_LINK"; then
  rollback_after_switch "$PREV_TARGET" "$PREV_BE_TARGET" "Failed to switch $CURRENT_LINK -> $NEW_FE_RELEASE_DIR"
fi

if ! sync_systemd_units_if_needed; then
  rollback_after_switch "$PREV_TARGET" "$PREV_BE_TARGET" "systemd unit validation/install/daemon-reload failed"
fi

if [[ -f "$SYSTEMD_DIR/abarenergy-backend.service" ]]; then
  if ! validate_systemd_unit_paths "$SYSTEMD_DIR/abarenergy-backend.service"; then
    rollback_after_switch "$PREV_TARGET" "$PREV_BE_TARGET" "backend systemd unit WorkingDirectory/ExecStart invalid"
  fi
fi
if [[ -f "$SYSTEMD_DIR/abarenergy-frontend.service" ]]; then
  if ! validate_systemd_unit_paths "$SYSTEMD_DIR/abarenergy-frontend.service"; then
    rollback_after_switch "$PREV_TARGET" "$PREV_BE_TARGET" "frontend systemd unit WorkingDirectory/ExecStart invalid"
  fi
fi

if ! run_privileged systemctl restart abarenergy-backend; then
  rollback_after_switch "$PREV_TARGET" "$PREV_BE_TARGET" "abarenergy-backend restart failed"
fi
if ! run_privileged systemctl restart abarenergy-frontend; then
  rollback_after_switch "$PREV_TARGET" "$PREV_BE_TARGET" "abarenergy-frontend restart failed"
fi
if ! run_privileged nginx -t; then
  rollback_after_switch "$PREV_TARGET" "$PREV_BE_TARGET" "nginx -t failed before reload (no reload performed)"
fi
if ! run_privileged systemctl reload nginx; then
  rollback_after_switch "$PREV_TARGET" "$PREV_BE_TARGET" "nginx reload failed"
fi
NGINX_RELOADED=true

log "[13/14] Verifying origin health & running read-only smoke tests..."
if ! wait_for_health "Backend origin" "$BACKEND_HEALTH_URL" "json_ok" "$HEALTH_MAX_ATTEMPTS" "$HEALTH_SLEEP_SECS" "X-Forwarded-Proto: $BACKEND_HEALTH_PROTO"; then
  rollback_after_switch "$PREV_TARGET" "$PREV_BE_TARGET" "Backend health check failed"
fi
if ! wait_for_health "Frontend origin (/fa)" "$FRONTEND_HEALTH_URL" "" "$HEALTH_MAX_ATTEMPTS" "$HEALTH_SLEEP_SECS"; then
  rollback_after_switch "$PREV_TARGET" "$PREV_BE_TARGET" "Frontend origin /fa check failed"
fi

if [[ ! -f "$SMOKE_TEST_SCRIPT" || ! -r "$SMOKE_TEST_SCRIPT" ]]; then
  rollback_after_switch "$PREV_TARGET" "$PREV_BE_TARGET" "Smoke test script missing or unreadable at $SMOKE_TEST_SCRIPT"
fi
if ! bash "$SMOKE_TEST_SCRIPT"; then
  rollback_after_switch "$PREV_TARGET" "$PREV_BE_TARGET" "Smoke test failed"
fi

# Promote previous/previous-backend pointers ONLY after the new release is verified healthy.
PREV_UPDATE_FAILED=false
if [[ -n "$PREV_TARGET" && -d "$PREV_TARGET" && "$PREV_TARGET" != "$NEW_FE_RELEASE_DIR" ]]; then
  if ! atomic_symlink "$PREV_TARGET" "$PREVIOUS_LINK"; then
    log "ERROR: Failed to update $PREVIOUS_LINK -> $PREV_TARGET (rollback pointer is stale!)"
    PREV_UPDATE_FAILED=true
  fi
fi
if [[ -n "$PREV_BE_TARGET" && -d "$PREV_BE_TARGET" && "$PREV_BE_TARGET" != "$NEW_BE_RELEASE_DIR" ]]; then
  if ! atomic_symlink "$PREV_BE_TARGET" "$PREVIOUS_BE_LINK"; then
    log "ERROR: Failed to update $PREVIOUS_BE_LINK -> $PREV_BE_TARGET (rollback pointer is stale!)"
    PREV_UPDATE_FAILED=true
  fi
fi

log "[14/14] Pruning old releases (keeping latest $KEEP_RELEASES)..."
if [[ ! "$KEEP_RELEASES" =~ ^[0-9]+$ || "$KEEP_RELEASES" -lt 2 ]]; then
  log "WARN: Invalid KEEP_RELEASES='$KEEP_RELEASES'; clamping to 2 to protect active & previous releases."
  KEEP_RELEASES=2
fi
CURRENT_FE_REAL="$(readlink -f "$CURRENT_LINK" 2>/dev/null || echo "")"
PREV_FE_REAL="$(readlink -f "$PREVIOUS_LINK" 2>/dev/null || echo "")"
CURRENT_BE_REAL="$(readlink -f "$CURRENT_BE_LINK" 2>/dev/null || echo "")"
PREV_BE_REAL="$(readlink -f "$PREVIOUS_BE_LINK" 2>/dev/null || echo "")"

if [[ -n "$CURRENT_FE_REAL" ]]; then
  while IFS= read -r old_rel; do
    [[ -n "$old_rel" && -d "$old_rel" ]] || continue
    old_rel_real="$(readlink -f "$old_rel" 2>/dev/null || echo "$old_rel")"
    old_rel_real="${old_rel_real%/}"
    if [[ "$CURRENT_FE_REAL" == "$old_rel_real" || "$CURRENT_FE_REAL" == "$old_rel_real/"* || \
          "$PREV_FE_REAL" == "$old_rel_real" || "$PREV_FE_REAL" == "$old_rel_real/"* || \
          "$CURRENT_BE_REAL" == "$old_rel_real" || "$CURRENT_BE_REAL" == "$old_rel_real/"* || \
          "$PREV_BE_REAL" == "$old_rel_real" || "$PREV_BE_REAL" == "$old_rel_real/"* ]]; then
      continue
    fi
    rm -rf "$old_rel"
  done < <(ls -1dt "$RELEASES_DIR"/* 2>/dev/null | tail -n +"$((KEEP_RELEASES + 1))" || true)
fi

DEPLOY_COMPLETED=true
log "=== DEPLOYMENT REPORT ==="
log "Active Release : $RELEASE_ID"
log "Next BUILD_ID  : $NEW_BUILD_ID"
log "Frontend Link  : $(readlink -f "$CURRENT_LINK" 2>/dev/null || echo 'unknown')"
log "Backend Link   : $(readlink -f "$CURRENT_BE_LINK" 2>/dev/null || echo 'unknown')"
log "Frontend Status: $(systemctl is-active abarenergy-frontend 2>/dev/null || echo 'unknown')"
log "Backend Status : $(systemctl is-active abarenergy-backend 2>/dev/null || echo 'unknown')"
log "Rollback Ready : FE=$( [[ -L "$PREVIOUS_LINK" ]] && readlink -f "$PREVIOUS_LINK" || echo 'none' ) | BE=$( [[ -L "$PREVIOUS_BE_LINK" ]] && readlink -f "$PREVIOUS_BE_LINK" || echo 'none' )"
if [[ "$PREV_UPDATE_FAILED" == true ]]; then
  log "ERROR: Live release is active and healthy, but previous rollback symlink update failed — manual inspection required."
  exit 1
fi
log "Deployment completed successfully."
