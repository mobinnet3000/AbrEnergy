#!/usr/bin/env bash
# ==============================================================================
# AbarEnergy Safe Nginx Configuration Installer (Snippet-First + Auto-Rollback)
#
# Installs /etc/nginx/snippets/abarenergy-security-headers.conf FIRST, then
# /etc/nginx/sites-available/abarenergy, tests with `nginx -t`, and reloads
# ONLY if syntax validation passes. On any failure, restores previous configs
# without reloading Nginx or deleting existing configuration.
#
# Usage:
#   sudo bash deploy/scripts/install-nginx-config.sh [--dry-run]
# ==============================================================================
set -euo pipefail

DRY_RUN=false
for arg in "$@"; do
  case "$arg" in
    --dry-run) DRY_RUN=true ;;
    *) echo "Unknown argument: $arg" >&2; exit 1 ;;
  esac
done

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
NGINX_SRC_DIR="${NGINX_SRC_DIR:-$(cd "$SCRIPT_DIR/../nginx" && pwd)}"
SNIPPET_SRC="${SNIPPET_SRC:-$NGINX_SRC_DIR/snippets/abarenergy-security-headers.conf}"
SITE_SRC="${SITE_SRC:-$NGINX_SRC_DIR/abarenergy.conf}"

SNIPPET_DST="${SNIPPET_DST:-/etc/nginx/snippets/abarenergy-security-headers.conf}"
SITE_DST="${SITE_DST:-/etc/nginx/sites-available/abarenergy}"
SITE_ENABLED_LINK="${SITE_ENABLED_LINK:-/etc/nginx/sites-enabled/abarenergy}"

[[ -f "$SNIPPET_SRC" && -r "$SNIPPET_SRC" ]] || { echo "ERROR: Missing snippet source: $SNIPPET_SRC" >&2; exit 1; }
[[ -f "$SITE_SRC" && -r "$SITE_SRC" ]] || { echo "ERROR: Missing site config source: $SITE_SRC" >&2; exit 1; }

# Verify site config references the exact snippet filename before touching destination
if ! grep -q "abarenergy-security-headers.conf" "$SITE_SRC"; then
  echo "ERROR: $SITE_SRC does not include abarenergy-security-headers.conf" >&2
  exit 1
fi

if [[ "$DRY_RUN" == true ]]; then
  echo "[DRY-RUN] 1. Would back up existing $SNIPPET_DST and $SITE_DST (if present)"
  echo "[DRY-RUN] 2. Would install snippet FIRST: $SNIPPET_SRC -> $SNIPPET_DST"
  echo "[DRY-RUN] 3. Would install site config:   $SITE_SRC -> $SITE_DST"
  echo "[DRY-RUN] 4. Would verify symlink:        $SITE_ENABLED_LINK -> $SITE_DST"
  echo "[DRY-RUN] 5. Would run: nginx -t (rollback both files on failure, no reload)"
  echo "[DRY-RUN] 6. Would run: systemctl reload nginx (rollback on failure)"
  exit 0
fi

BACKUP_DIR="$(mktemp -d "${TMPDIR:-/tmp}/abarenergy-nginx-bak.XXXXXX")"
SNIPPET_EXISTED=false
SITE_EXISTED=false
LINK_CREATED=false
CHANGED=false

restore_configs() {
  set +e
  trap '' INT TERM HUP
  rm -f "${SNIPPET_DST}.tmp.$$" "${SITE_DST}.tmp.$$" 2>/dev/null || true
  if [[ "$CHANGED" != true ]]; then
    return 0
  fi
  echo "[ROLLBACK] Restoring previous Nginx configuration files..." >&2
  local rc=0
  if [[ "$LINK_CREATED" == true ]]; then
    rm -f "$SITE_ENABLED_LINK" || rc=1
    LINK_CREATED=false
  fi
  if [[ "$SNIPPET_EXISTED" == true ]]; then
    if ! cp -a "$BACKUP_DIR/snippet.bak" "${SNIPPET_DST}.tmp.$$" || ! mv -f "${SNIPPET_DST}.tmp.$$" "$SNIPPET_DST"; then
      rm -f "${SNIPPET_DST}.tmp.$$" 2>/dev/null || true
      echo "[ROLLBACK] ERROR: Failed to restore $SNIPPET_DST" >&2
      rc=1
    fi
  else
    rm -f "$SNIPPET_DST" || rc=1
  fi
  if [[ "$SITE_EXISTED" == true ]]; then
    if ! cp -a "$BACKUP_DIR/site.bak" "${SITE_DST}.tmp.$$" || ! mv -f "${SITE_DST}.tmp.$$" "$SITE_DST"; then
      rm -f "${SITE_DST}.tmp.$$" 2>/dev/null || true
      echo "[ROLLBACK] ERROR: Failed to restore $SITE_DST" >&2
      rc=1
    fi
  else
    rm -f "$SITE_DST" || rc=1
  fi
  if [[ "$rc" -eq 0 ]]; then
    CHANGED=false
  fi
  return "$rc"
}

cleanup() {
  rm -f "${SNIPPET_DST}.tmp.$$" "${SITE_DST}.tmp.$$" 2>/dev/null || true
  rm -rf "$BACKUP_DIR" 2>/dev/null || true
}

trap cleanup EXIT
trap 'restore_configs; exit 130' INT
trap 'restore_configs; exit 143' TERM
trap 'restore_configs; exit 129' HUP

mkdir -p "$(dirname "$SNIPPET_DST")" "$(dirname "$SITE_DST")" "$(dirname "$SITE_ENABLED_LINK")"

# Reject misconfigured sites-enabled entry (wrong symlink target or regular file)
if [[ -L "$SITE_ENABLED_LINK" ]]; then
  ENABLED_TARGET="$(readlink -f "$SITE_ENABLED_LINK" 2>/dev/null || echo '')"
  EXPECTED_TARGET="$(readlink -f "$SITE_DST" 2>/dev/null || echo "$SITE_DST")"
  if [[ "$ENABLED_TARGET" != "$EXPECTED_TARGET" ]]; then
    echo "ERROR: $SITE_ENABLED_LINK points to unexpected target '$ENABLED_TARGET' (expected '$EXPECTED_TARGET')." >&2
    exit 1
  fi
elif [[ -e "$SITE_ENABLED_LINK" ]]; then
  echo "ERROR: $SITE_ENABLED_LINK exists and is not a symlink to $SITE_DST." >&2
  exit 1
fi

if [[ -e "$SNIPPET_DST" || -L "$SNIPPET_DST" ]]; then
  cp -a "$SNIPPET_DST" "$BACKUP_DIR/snippet.bak"
  SNIPPET_EXISTED=true
fi
if [[ -e "$SITE_DST" || -L "$SITE_DST" ]]; then
  cp -a "$SITE_DST" "$BACKUP_DIR/site.bak"
  SITE_EXISTED=true
fi

# Step 1: Install snippet FIRST so site config include always resolves
CHANGED=true
cp -a "$SNIPPET_SRC" "${SNIPPET_DST}.tmp.$$"
mv -f "${SNIPPET_DST}.tmp.$$" "$SNIPPET_DST"
echo "[1/4] Installed security headers snippet: $SNIPPET_DST"

# Step 2: Install site config
cp -a "$SITE_SRC" "${SITE_DST}.tmp.$$"
mv -f "${SITE_DST}.tmp.$$" "$SITE_DST"
echo "[2/4] Installed site config: $SITE_DST"

if [[ ! -L "$SITE_ENABLED_LINK" && ! -e "$SITE_ENABLED_LINK" ]]; then
  ln -s "$SITE_DST" "$SITE_ENABLED_LINK"
  LINK_CREATED=true
fi

# Step 3: Syntax check BEFORE reload
if ! nginx -t; then
  echo "ERROR: nginx -t failed! Restoring previous configuration without reloading Nginx." >&2
  restore_configs
  exit 1
fi
echo "[3/4] nginx -t passed"

# Step 4: Graceful reload
if ! systemctl reload nginx; then
  echo "ERROR: systemctl reload nginx failed! Restoring previous configuration." >&2
  restore_configs
  exit 1
fi
CHANGED=false
echo "[4/4] Nginx reloaded successfully"
