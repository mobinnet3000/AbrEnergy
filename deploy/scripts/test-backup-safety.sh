#!/usr/bin/env bash
# ==============================================================================
# AbarEnergy Isolated Backup Safety Test Suite
# Tests backup.sh with mocked pg_dump/pg_restore in a temporary sandbox.
# Covers: normal backup + no-deletion policy, pg_dump failure, pg_restore -l
# failure, low disk space, and SIGTERM interruption cleanup.
# ==============================================================================
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
BACKUP_SCRIPT="$SCRIPT_DIR/backup.sh"

SANDBOX="$(mktemp -d)"
trap 'rm -rf "$SANDBOX"' EXIT

PASS=0
FAIL=0

assert_eq() {
  local label="$1"
  local actual="$2"
  local expected="$3"
  if [[ "$actual" == "$expected" ]]; then
    echo "  [PASS] $label (got: $actual)"
    PASS=$((PASS + 1))
  else
    echo "  [FAIL] $label (expected: '$expected', got: '$actual')"
    FAIL=$((FAIL + 1))
  fi
}

setup_backup_sandbox() {
  local name="$1"
  local root="$SANDBOX/$name"
  mkdir -p "$root/bin" "$root/app/AbrEnergy/media/uploads" "$root/app/abr-energy-frontend/.next/static" \
           "$root/backups/db" "$root/etc" "$root/state"

  echo "manage.py" > "$root/app/AbrEnergy/manage.py"
  echo "media-sample" > "$root/app/AbrEnergy/media/uploads/sample.png"
  echo "build-123" > "$root/app/abr-energy-frontend/.next/BUILD_ID"
  echo "server {}" > "$root/etc/nginx.conf"
  echo "add_header X-Frame-Options DENY;" > "$root/etc/sec.conf"
  echo "[Service]" > "$root/etc/be.service"
  echo "[Service]" > "$root/etc/fe.service"
  echo "/var/log/abarenergy/*.log {}" > "$root/etc/logrotate"

  cat > "$root/app/AbrEnergy/.env" <<'EOF'
DB_NAME=abarenergy_prod
DB_USER=abarenergy
DB_PASSWORD=SUPER_SECRET_BACKUP_PW_DO_NOT_LEAK
SECRET_KEY=SUPER_SECRET_DJANGO_KEY_DO_NOT_LEAK
EOF

  # Old backup that MUST NEVER be deleted
  echo "old-dump" > "$root/backups/db/abrenv_20200101_000000.dump"

  cat > "$root/bin/pg_dump" <<'EOF'
#!/usr/bin/env bash
if [[ "${MOCK_BACKUP_FAIL:-}" == "pg_dump_sleep" ]]; then
  echo "DUMP_STARTED" > "$MOCK_STATE_DIR/dump_started"
  sleep 10
fi
if [[ "${MOCK_BACKUP_FAIL:-}" == "pg_dump_fail" ]]; then
  echo "pg_dump: connection refused" >&2
  exit 1
fi
if [[ "${MOCK_BACKUP_FAIL:-}" == "pg_dump_empty" ]]; then
  exit 0
fi
echo "PGDMP-MOCK-ARCHIVE"
exit 0
EOF

  cat > "$root/bin/pg_restore" <<'EOF'
#!/usr/bin/env bash
if [[ "${MOCK_BACKUP_FAIL:-}" == "pg_restore_fail" ]]; then
  echo "pg_restore: [archiver] input file is corrupt" >&2
  exit 1
fi
if [[ "${MOCK_BACKUP_FAIL:-}" == "pg_restore_empty" ]]; then
  exit 0
fi
if [[ "${MOCK_BACKUP_FAIL:-}" == "pg_restore_comments_only" ]]; then
  printf '; Archive created at 2026-12-20\n; DBNAME: abarenergy_prod\n'
  exit 0
fi
echo "1; 0 0 TABLE DATA core_sitesettings abarenergy"
exit 0
EOF

  chmod +x "$root/bin/"*
  echo "$root"
}

run_backup() {
  local root="$1"
  PATH="$root/bin:$PATH" \
  APP_ROOT="$root/app" \
  BACKEND_DIR="$root/app/AbrEnergy" \
  FRONTEND_SRC_DIR="$root/app/abr-energy-frontend" \
  BACKUP_ROOT="$root/backups" \
  BACKUP_DATE="20261219_220000" \
  MIN_FREE_MB="${MIN_FREE_MB:-10}" \
  NGINX_SITE_CONF="$root/etc/nginx.conf" \
  NGINX_SEC_SNIPPET="$root/etc/sec.conf" \
  SYSTEMD_BE_UNIT="$root/etc/be.service" \
  SYSTEMD_FE_UNIT="$root/etc/fe.service" \
  LOGROTATE_CONF="$root/etc/logrotate" \
  MOCK_STATE_DIR="$root/state" \
  bash "$BACKUP_SCRIPT"
}

echo "=== Running Phase 31 Isolated Backup Safety Tests ==="

# 1. Normal backup + no-deletion policy + no secret leakage
echo "[Scenario 1] Full backup, archive verification, no-delete policy, no secrets"
B1="$(setup_backup_sandbox b1)"
run_backup "$B1" > "$B1/out.txt" 2>&1
assert_eq "backup exits 0" "$?" "0"
assert_eq "db dump created" "$([[ -f "$B1/backups/db/abrenv_20261219_220000.dump" ]] && echo yes || echo no)" "yes"
assert_eq "old db dump preserved (no auto-delete)" "$([[ -f "$B1/backups/db/abrenv_20200101_000000.dump" ]] && echo yes || echo no)" "yes"
assert_eq "media archive created" "$([[ -f "$B1/backups/media/media_20261219_220000.tar.gz" ]] && echo yes || echo no)" "yes"
assert_eq "backend archive created" "$([[ -f "$B1/backups/backend/backend_20261219_220000.tar.gz" ]] && echo yes || echo no)" "yes"
assert_eq "frontend archive created" "$([[ -f "$B1/backups/frontend/frontend_20261219_220000.tar.gz" ]] && echo yes || echo no)" "yes"
assert_eq "sysconf archive created" "$([[ -f "$B1/backups/config/sysconf_20261219_220000.tar.gz" ]] && echo yes || echo no)" "yes"
assert_eq "no .tmp files remain" "$(find "$B1/backups" -name '*.tmp*' | wc -l | tr -d ' ')" "0"
assert_eq "no .env in backend archive" "$(tar -tzf "$B1/backups/backend/backend_20261219_220000.tar.gz" | grep -c '\.env' || true)" "0"
assert_eq "no secret in backup log" "$(grep -c 'SUPER_SECRET' "$B1/out.txt" || true)" "0"
assert_eq "checksums manifest created" "$([[ -f "$B1/backups/config/backup_20261219_220000.sha256" ]] && echo yes || echo no)" "yes"
assert_eq "checksums manifest has 5 artifact hashes" "$(wc -l < "$B1/backups/config/backup_20261219_220000.sha256" | tr -d ' ')" "5"
assert_eq "no secret in checksums manifest" "$(grep -c 'SUPER_SECRET' "$B1/backups/config/backup_20261219_220000.sha256" || true)" "0"
assert_eq "backup.sh never chmods BACKUP_ROOT" "$(grep -E 'chmod[[:space:]]+700[[:space:]]+"\$BACKUP_ROOT"' "$BACKUP_SCRIPT" | wc -l | tr -d ' ')" "0"

# 2. pg_dump failure & empty dump
echo "[Scenario 2] pg_dump failure & empty dump leave no .tmp or partial final dump"
B2="$(setup_backup_sandbox b2)"
set +e
MOCK_BACKUP_FAIL=pg_dump_fail run_backup "$B2" > "$B2/out1.txt" 2>&1
rc1=$?
MOCK_BACKUP_FAIL=pg_dump_empty run_backup "$B2" > "$B2/out2.txt" 2>&1
rc2=$?
set -e
assert_eq "pg_dump fail exits non-zero" "$([[ $rc1 -ne 0 ]] && echo ok || echo bad)" "ok"
assert_eq "pg_dump empty exits non-zero" "$([[ $rc2 -ne 0 ]] && echo ok || echo bad)" "ok"
assert_eq "no final dump created on pg_dump failure" "$([[ -e "$B2/backups/db/abrenv_20261219_220000.dump" ]] && echo yes || echo no)" "no"
assert_eq "no .tmp left on pg_dump failure" "$(find "$B2/backups" -name '*.tmp*' | wc -l | tr -d ' ')" "0"

# 3. pg_restore -l failure
echo "[Scenario 3] pg_restore -l verification failure"
B3="$(setup_backup_sandbox b3)"
set +e
MOCK_BACKUP_FAIL=pg_restore_fail run_backup "$B3" > "$B3/out.txt" 2>&1
rc=$?
set -e
assert_eq "pg_restore -l fail exits non-zero" "$([[ $rc -ne 0 ]] && echo ok || echo bad)" "ok"
assert_eq "no final dump promoted on pg_restore -l failure" "$([[ -e "$B3/backups/db/abrenv_20261219_220000.dump" ]] && echo yes || echo no)" "no"
assert_eq "no .tmp left on pg_restore -l failure" "$(find "$B3/backups" -name '*.tmp*' | wc -l | tr -d ' ')" "0"

# 4. Insufficient disk space
echo "[Scenario 4] Low disk space rejection"
B4="$(setup_backup_sandbox b4)"
set +e
MIN_FREE_MB=999999999 run_backup "$B4" > "$B4/out.txt" 2>&1
rc=$?
set -e
assert_eq "low disk exits non-zero" "$([[ $rc -ne 0 ]] && echo ok || echo bad)" "ok"
assert_eq "no dump created on low disk" "$([[ -e "$B4/backups/db/abrenv_20261219_220000.dump" ]] && echo yes || echo no)" "no"

# 5. SIGTERM mid-backup
echo "[Scenario 5] SIGTERM mid-backup cleans up .tmp and leaves no partial final file"
B5="$(setup_backup_sandbox b5)"
set +e
MOCK_BACKUP_FAIL=pg_dump_sleep run_backup "$B5" > "$B5/out.txt" 2>&1 &
pid_b=$!
for _ in $(seq 1 30); do
  [[ -f "$B5/state/dump_started" ]] && break
  sleep 0.2
done
kill -TERM "$pid_b" 2>/dev/null || true
wait "$pid_b" 2>/dev/null || true
set -e
assert_eq "no final dump created on SIGTERM" "$([[ -e "$B5/backups/db/abrenv_20261219_220000.dump" ]] && echo yes || echo no)" "no"
assert_eq "no .tmp files left after SIGTERM" "$(find "$B5/backups" -name '*.tmp*' | wc -l | tr -d ' ')" "0"

# 6. REQUIRE_ROOT enforcement (no secret leak, no partial backup, old dump preserved)
echo "[Scenario 6] REQUIRE_ROOT=true rejects unprivileged execution cleanly"
B6="$(setup_backup_sandbox b6)"
set +e
REQUIRE_ROOT=true run_backup "$B6" > "$B6/out.txt" 2>&1
rc=$?
set -e
if [[ "$(id -u)" -ne 0 ]]; then
  assert_eq "REQUIRE_ROOT=true exits non-zero for non-root" "$([[ $rc -ne 0 ]] && echo ok || echo bad)" "ok"
  assert_eq "REQUIRE_ROOT message mentions sudo/root" "$(grep -qi 'sudo\|root' "$B6/out.txt" && echo yes || echo no)" "yes"
  assert_eq "old dump untouched when rejected" "$([[ -f "$B6/backups/db/abrenv_20200101_000000.dump" ]] && echo yes || echo no)" "yes"
  assert_eq "no new dump created when rejected" "$([[ -e "$B6/backups/db/abrenv_20261219_220000.dump" ]] && echo yes || echo no)" "no"
else
  echo "  [SKIP] Running as root; non-root REQUIRE_ROOT check skipped"
fi

# 7. Refuses to overwrite existing backup targets & rejects empty pg_restore TOC
echo "[Scenario 7] No-overwrite policy & empty pg_restore -l TOC rejection"
B7="$(setup_backup_sandbox b7)"
set +e
MOCK_BACKUP_FAIL=pg_restore_empty run_backup "$B7" > "$B7/out_empty.txt" 2>&1
rc_empty=$?
set -e
assert_eq "empty pg_restore -l TOC rejected" "$([[ $rc_empty -ne 0 ]] && echo ok || echo bad)" "ok"
assert_eq "no final dump created on empty TOC" "$([[ -e "$B7/backups/db/abrenv_20261219_220000.dump" ]] && echo yes || echo no)" "no"
assert_eq "no .tmp left on empty TOC" "$(find "$B7/backups" -name '*.tmp*' | wc -l | tr -d ' ')" "0"

echo "old-keep" > "$B7/backups/db/abrenv_20261219_220000.dump"
set +e
run_backup "$B7" > "$B7/out_overwrite.txt" 2>&1
rc_ow=$?
set -e
assert_eq "existing backup target not overwritten (non-zero)" "$([[ $rc_ow -ne 0 ]] && echo ok || echo bad)" "ok"
assert_eq "existing backup target content intact" "$(cat "$B7/backups/db/abrenv_20261219_220000.dump")" "old-keep"

# 8. WRN-05: Concurrent backup blocked by lock
echo "[Scenario 8] WRN-05: Concurrent backup rejected by lock"
B8="$(setup_backup_sandbox b8)"
set +e
MOCK_BACKUP_FAIL=pg_dump_sleep run_backup "$B8" > "$B8/out1.txt" 2>&1 &
pid_b1=$!
for _ in $(seq 1 30); do
  [[ -f "$B8/state/dump_started" ]] && break
  sleep 0.2
done
run_backup "$B8" > "$B8/out2.txt" 2>&1
rc_b2=$?
kill -TERM "$pid_b1" 2>/dev/null || true
wait "$pid_b1" 2>/dev/null || true
set -e
assert_eq "concurrent backup exits non-zero" "$([[ $rc_b2 -ne 0 ]] && echo ok || echo bad)" "ok"
assert_eq "concurrent backup logs already in progress" "$(grep -qi 'already in progress' "$B8/out2.txt" && echo yes || echo no)" "yes"

# 9. WRN-06: Safe .env parsing without executing shell code + comments-only TOC rejection
echo "[Scenario 9] WRN-06: Safe .env parsing (no shell exec) & comments-only pg_restore TOC rejected"
B9="$(setup_backup_sandbox b9)"
cat > "$B9/app/AbrEnergy/.env" <<EOF
DB_NAME=abarenergy_prod
DB_USER=abarenergy
DB_PASSWORD='p@ss\$(touch $B9/state/pwned)#123'
EOF
run_backup "$B9" > "$B9/out_env.txt" 2>&1
assert_eq "safe env parsing succeeds" "$?" "0"
assert_eq "no shell command executed from .env" "$([[ -e "$B9/state/pwned" ]] && echo PWNED || echo safe)" "safe"
assert_eq "special password not leaked in log" "$(grep -c 'p@ss' "$B9/out_env.txt" || true)" "0"

B9B="$(setup_backup_sandbox b9b)"
set +e
MOCK_BACKUP_FAIL=pg_restore_comments_only run_backup "$B9B" > "$B9B/out_toc.txt" 2>&1
rc_toc=$?
set -e
assert_eq "comments-only pg_restore TOC rejected" "$([[ $rc_toc -ne 0 ]] && echo ok || echo bad)" "ok"
assert_eq "no final dump created on comments-only TOC" "$([[ -e "$B9B/backups/db/abrenv_20261219_220000.dump" ]] && echo yes || echo no)" "no"

# 10. WRN-17: Late failure leaves ZERO partial final artifacts (two-phase commit)
echo "[Scenario 10] WRN-17: Late failure in sysconf tar leaves zero partial final artifacts"
B10="$(setup_backup_sandbox b10)"
mkdir -p "$B10/fakebin"
cat > "$B10/fakebin/tar" <<'EOF'
#!/usr/bin/env bash
for a in "$@"; do
  if [[ "$a" == *"sysconf_"* ]]; then
    echo "tar: simulated sysconf error" >&2
    exit 2
  fi
done
exec /usr/bin/tar "$@"
EOF
chmod +x "$B10/fakebin/tar"
set +e
PATH="$B10/fakebin:$PATH" run_backup "$B10" > "$B10/out.txt" 2>&1
rc_10=$?
set -e
assert_eq "late tar failure exits non-zero" "$([[ $rc_10 -ne 0 ]] && echo ok || echo bad)" "ok"
assert_eq "tar error NOT swallowed" "$(grep -q 'simulated sysconf error' "$B10/out.txt" && echo yes || echo no)" "yes"
assert_eq "no partial db dump promoted on late failure" "$([[ -e "$B10/backups/db/abrenv_20261219_220000.dump" ]] && echo yes || echo no)" "no"
assert_eq "no partial media archive promoted on late failure" "$([[ -e "$B10/backups/media/media_20261219_220000.tar.gz" ]] && echo yes || echo no)" "no"
assert_eq "no partial backend archive promoted on late failure" "$([[ -e "$B10/backups/backend/backend_20261219_220000.tar.gz" ]] && echo yes || echo no)" "no"
assert_eq "no .tmp left on late failure" "$(find "$B10/backups" -name '*.tmp*' | wc -l | tr -d ' ')" "0"
assert_eq "old dump still preserved on late failure" "$([[ -f "$B10/backups/db/abrenv_20200101_000000.dump" ]] && echo yes || echo no)" "yes"

# 11. Mid-promotion failure inside promote_all_artifacts rolls back promoted artifacts
echo "[Scenario 11] Mid-promotion failure in promote_all_artifacts leaves zero partial artifacts"
B11="$(setup_backup_sandbox b11)"
mkdir -p "$B11/fakebin"
cat > "$B11/fakebin/mv" <<'EOF'
#!/usr/bin/env bash
for a in "$@"; do
  if [[ "$a" == *"backend_20261219_220000.tar.gz" && "$a" != *".tmp."* ]]; then
    echo "mv: simulated mid-commit failure on backend archive" >&2
    exit 1
  fi
done
exec /usr/bin/mv "$@"
EOF
chmod +x "$B11/fakebin/mv"
set +e
PATH="$B11/fakebin:$PATH" run_backup "$B11" > "$B11/out.txt" 2>&1
rc_11=$?
set -e
assert_eq "mid-promotion failure exits non-zero" "$([[ $rc_11 -ne 0 ]] && echo ok || echo bad)" "ok"
assert_eq "promoted db dump rolled back on mid-commit failure" "$([[ -e "$B11/backups/db/abrenv_20261219_220000.dump" ]] && echo leaked || echo clean)" "clean"
assert_eq "promoted media archive rolled back on mid-commit failure" "$([[ -e "$B11/backups/media/media_20261219_220000.tar.gz" ]] && echo leaked || echo clean)" "clean"
assert_eq "no checksum manifest left on mid-commit failure" "$([[ -e "$B11/backups/config/backup_20261219_220000.sha256" ]] && echo leaked || echo clean)" "clean"
assert_eq "no .tmp left on mid-commit failure" "$(find "$B11/backups" -name '*.tmp*' | wc -l | tr -d ' ')" "0"
assert_eq "old dump still preserved" "$([[ -f "$B11/backups/db/abrenv_20200101_000000.dump" ]] && echo yes || echo no)" "yes"

# 12. Inline comment & whitespace trimming in load_db_env_safe
echo "[Scenario 12] Safe .env parser trims whitespace & unquoted inline comments"
B12="$(setup_backup_sandbox b12)"
cat > "$B12/app/AbrEnergy/.env" <<'EOF'
DB_NAME = abarenergy_prod # production database
DB_USER =   abarenergy  # db user
DB_PASSWORD = 'pw#withhash'
EOF
cat > "$B12/bin/pg_dump" <<'EOF'
#!/usr/bin/env bash
printf 'DB=%s|USER=%s|PW=%s\n' "${*: -1}" "$6" "$PGPASSWORD" > "$MOCK_STATE_DIR/pg_args.txt"
echo "PGDMP-MOCK-ARCHIVE"
EOF
chmod +x "$B12/bin/pg_dump"
run_backup "$B12" > "$B12/out.txt" 2>&1
assert_eq "backup with inline comments succeeds" "$?" "0"
assert_eq "DB_NAME trimmed cleanly" "$(cat "$B12/state/pg_args.txt")" "DB=abarenergy_prod|USER=abarenergy|PW=pw#withhash"

# 13. Live media/ tar exit 1 ("file changed as we read it") warns & succeeds; exit 2 fails
echo "[Scenario 13] Live media tar rc=1 (changed while reading) warns; fatal rc=2 fails"
B13="$(setup_backup_sandbox b13)"
mkdir -p "$B13/fakebin"
cat > "$B13/fakebin/tar" <<'EOF'
#!/usr/bin/env bash
if [[ "${1:-}" == "-czf" && "${2:-}" == *"media_"*".tmp."* ]]; then
  /usr/bin/tar "$@"
  echo "tar: media/uploads/sample.png: file changed as we read it" >&2
  exit 1
fi
exec /usr/bin/tar "$@"
EOF
chmod +x "$B13/fakebin/tar"
PATH="$B13/fakebin:$PATH" run_backup "$B13" > "$B13/out_rc1.txt" 2>&1
assert_eq "media live-change rc=1 exits 0" "$?" "0"
assert_eq "media live-change logged WARN" "$(grep -qi 'WARN: Live media file changed' "$B13/out_rc1.txt" && echo yes || echo no)" "yes"
assert_eq "media archive still created and valid" "$([[ -f "$B13/backups/media/media_20261219_220000.tar.gz" ]] && echo yes || echo no)" "yes"

B13B="$(setup_backup_sandbox b13b)"
mkdir -p "$B13B/fakebin"
cat > "$B13B/fakebin/tar" <<'EOF'
#!/usr/bin/env bash
for a in "$@"; do
  if [[ "$a" == *"media_"*".tmp."* ]]; then
    echo "tar: Cannot open: Permission denied" >&2
    exit 2
  fi
done
exec /usr/bin/tar "$@"
EOF
chmod +x "$B13B/fakebin/tar"
set +e
PATH="$B13B/fakebin:$PATH" run_backup "$B13B" > "$B13B/out_rc2.txt" 2>&1
rc_13b=$?
set -e
assert_eq "media fatal rc=2 exits non-zero" "$([[ $rc_13b -ne 0 ]] && echo ok || echo bad)" "ok"
assert_eq "no final db dump promoted on media rc=2" "$([[ -e "$B13B/backups/db/abrenv_20261219_220000.dump" ]] && echo leaked || echo clean)" "clean"

echo "=== Backup Safety Summary: PASS=$PASS FAIL=$FAIL ==="
[[ "$FAIL" -eq 0 ]]
