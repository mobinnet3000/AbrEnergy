#!/usr/bin/env bash
# ==============================================================================
# AbarEnergy Deployment & Rollback Isolated Safety Test Suite
# Runs entirely inside a temporary sandbox directory with mocked system tools
# (systemctl, nginx, curl, sudo, npm, python3, git) and real POSIX symlinks.
# Never touches /opt/abarenergy, /etc/nginx, /etc/systemd, or production DB.
# ==============================================================================
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
DEPLOY_SCRIPT="$SCRIPT_DIR/deploy.sh"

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

setup_sandbox_env() {
  local name="$1"
  local root="$SANDBOX/$name"
  mkdir -p "$root/bin" "$root/app/AbrEnergy" "$root/app/abr-energy-frontend/.next/static" \
           "$root/app/abr-energy-frontend/node_modules" "$root/app/releases" "$root/logs" "$root/state"

  # Initial valid frontend build (orig-build-0) and backend marker
  echo "orig-build-0" > "$root/app/abr-energy-frontend/.next/BUILD_ID"
  echo '{"name":"abr-energy-frontend"}' > "$root/app/abr-energy-frontend/package.json"
  echo "#!/usr/bin/env python3" > "$root/app/AbrEnergy/manage.py"
  (cd "$root/app" && sha256sum AbrEnergy/manage.py > "$root/valid.sha256")
  cat > "$root/app/AbrEnergy/.env" <<'EOF'
SECRET_KEY=SUPER_SECRET_BACKEND_KEY_DO_NOT_LEAK
DB_PASSWORD=SUPER_SECRET_DB_PASS_DO_NOT_LEAK
EOF
  cat > "$root/app/abr-energy-frontend/.env.production" <<'EOF'
NEXT_PUBLIC_SITE_URL=https://abarenergy.com
NEXT_PUBLIC_API_URL=https://abarenergy.com/api/v1
EOF

  # Default passing smoke-test.sh
  cat > "$root/smoke-test.sh" <<'EOF'
#!/usr/bin/env bash
if [[ "${MOCK_FAIL_STAGE:-}" == "smoke_sleep" || "${MOCK_FAIL_STAGE:-}" == "rollback_slow_sigterm" ]]; then
  echo "SMOKE_STARTED" > "$MOCK_STATE_DIR/smoke_started"
  sleep 10
fi
if [[ "${MOCK_FAIL_STAGE:-}" == "smoke" ]]; then
  exit 1
fi
exit 0
EOF
  chmod +x "$root/smoke-test.sh"

  # Default passing backup.sh
  cat > "$root/backup.sh" <<'EOF'
#!/usr/bin/env bash
echo "backup_run" >> "$MOCK_STATE_DIR/events.log"
if [[ "${MOCK_FAIL_STAGE:-}" == "backup_fail" ]]; then
  echo "mock backup failed" >&2
  exit 1
fi
exit 0
EOF
  chmod +x "$root/backup.sh"

  # Mock binaries
  cat > "$root/bin/sudo" <<'EOF'
#!/usr/bin/env bash
if [[ "${1:-}" == "-n" && "${2:-}" == "true" ]]; then exit 0; fi
if [[ "${1:-}" == "-v" ]]; then exit 0; fi
exec "$@"
EOF

  cat > "$root/bin/systemctl" <<'EOF'
#!/usr/bin/env bash
cmd="${1:-}"; svc="${2:-}"
echo "$cmd $svc" >> "$MOCK_STATE_DIR/systemctl.log"
if [[ "$cmd" == "daemon-reload" && "${MOCK_FAIL_STAGE:-}" == "daemon_reload" ]]; then exit 1; fi
if [[ "$cmd" == "daemon-reload" && "${MOCK_FAIL_STAGE:-}" == "daemon_reload_rollback" ]]; then
  if [[ -f "$MOCK_STATE_DIR/dr_once" ]]; then exit 1; fi
  touch "$MOCK_STATE_DIR/dr_once"
fi
if [[ "$cmd" == "restart" && "$svc" == "abarenergy-backend" && "${MOCK_FAIL_STAGE:-}" == "rollback_slow_sigterm" ]]; then
  if [[ -f "$MOCK_STATE_DIR/smoke_started" ]]; then
    echo "ROLLBACK_RESTART_STARTED" > "$MOCK_STATE_DIR/rollback_restart_started"
    sleep 3
  fi
fi
if [[ "$cmd" == "restart" && "$svc" == "abarenergy-backend" && "${MOCK_FAIL_STAGE:-}" == "be_restart" ]]; then exit 1; fi
if [[ "$cmd" == "restart" && "$svc" == "abarenergy-frontend" && "${MOCK_FAIL_STAGE:-}" == "fe_restart" ]]; then
  if [[ ! -f "$MOCK_STATE_DIR/fe_failed_once" ]]; then
    touch "$MOCK_STATE_DIR/fe_failed_once"
    exit 1
  fi
fi
if [[ "$cmd" == "reload" && "$svc" == "nginx" && "${MOCK_FAIL_STAGE:-}" == "nginx_reload" ]]; then exit 1; fi
if [[ "$cmd" == "is-active" ]]; then echo "active"; exit 0; fi
exit 0
EOF

  cat > "$root/bin/nginx" <<'EOF'
#!/usr/bin/env bash
echo "nginx $*" >> "$MOCK_STATE_DIR/nginx.log"
if [[ "${1:-}" == "-t" && "${MOCK_FAIL_STAGE:-}" == "nginx_test" ]]; then exit 1; fi
if [[ "${1:-}" == "-t" && "${MOCK_FAIL_STAGE:-}" == "nginx_test_second" ]]; then
  if [[ -f "$MOCK_STATE_DIR/nginx_t_once" ]]; then exit 1; fi
  touch "$MOCK_STATE_DIR/nginx_t_once"
fi
exit 0
EOF

  cat > "$root/bin/curl" <<'EOF'
#!/usr/bin/env bash
url="${*: -1}"
has_xfp=false
prev=""
for arg in "$@"; do
  if [[ "$prev" == "-H" && "$arg" == "X-Forwarded-Proto: https" ]]; then
    has_xfp=true
  fi
  prev="$arg"
done
echo "curl xfp=$has_xfp url=$url" >> "$MOCK_STATE_DIR/curl.log"
if [[ "$url" == *"/api/v1/health/"* ]]; then
  if [[ "${MOCK_FAIL_STAGE:-}" == "be_health_timeout" ]]; then exit 28; fi
  if [[ "${MOCK_FAIL_STAGE:-}" == "be_health_301" || ( "$url" == "http://127.0.0.1:"* && "$has_xfp" != true ) ]]; then
    printf '\n301'
    exit 0
  fi
  if [[ "${MOCK_FAIL_STAGE:-}" == "be_health_bad_json" ]]; then
    printf 'not-json\n200'
    exit 0
  fi
  if [[ "${MOCK_FAIL_STAGE:-}" == "be_health_not_ok" ]]; then
    printf '{"status":"error"}\n200'
    exit 0
  fi
  if [[ "${MOCK_FAIL_STAGE:-}" == "be_health" ]]; then exit 1; fi
  printf '{"status":"ok"}\n200'
  exit 0
fi
if [[ "$url" == *"/fa"* ]]; then
  if [[ "${MOCK_FAIL_STAGE:-}" == "fe_health" ]]; then exit 1; fi
  printf '<html dir="rtl">ok</html>\n200'
  exit 0
fi
printf '\n200'
exit 0
EOF

  cat > "$root/bin/npm" <<'EOF'
#!/usr/bin/env bash
sub="${1:-}"
if [[ "$sub" == "ci" && "${MOCK_FAIL_STAGE:-}" == "npm_ci" ]]; then exit 1; fi
if [[ "$sub" == "run" && "${2:-}" == "build" ]]; then
  if [[ "${MOCK_FAIL_STAGE:-}" == "build_sleep" ]]; then
    sleep 4
  fi
  if [[ "${MOCK_FAIL_STAGE:-}" == "build" ]]; then exit 1; fi
  mkdir -p .next/static
  echo "${MOCK_BUILD_ID:-build-new}" > .next/BUILD_ID
fi
exit 0
EOF

  cat > "$root/bin/chown" <<'EOF'
#!/usr/bin/env bash
exit 0
EOF

  cat > "$root/bin/git" <<'EOF'
#!/usr/bin/env bash
echo "release/v1.0"
EOF

  cat > "$root/bin/node" <<'EOF'
#!/usr/bin/env bash
echo "v20.11.0"
EOF

  cat > "$root/bin/python3" <<'EOF'
#!/usr/bin/env bash
if [[ "${1:-}" == "--version" ]]; then
  echo "Python 3.12.0"
  exit 0
fi
if command -v python >/dev/null 2>&1; then
  exec python "$@"
fi
exit 1
EOF

  chmod +x "$root/bin/"*
  echo "$root"
}

run_deploy() {
  local root="$1"
  shift
  PATH="$root/bin:$PATH" \
  APP_ROOT="$root/app" \
  BACKEND_DIR="$root/app/AbrEnergy" \
  FRONTEND_SRC_DIR="$root/app/abr-energy-frontend" \
  SNAPSHOT_SRC_DIR="${SNAPSHOT_SRC_DIR:-}" \
  ALLOW_INPLACE_SOURCE="${ALLOW_INPLACE_SOURCE:-false}" \
  RELEASES_DIR="$root/app/releases" \
  VENVS_DIR="${VENVS_DIR:-$root/app/venvs}" \
  CURRENT_LINK="$root/app/current" \
  PREVIOUS_LINK="$root/app/previous" \
  CURRENT_BE_LINK="$root/app/current-backend" \
  PREVIOUS_BE_LINK="$root/app/previous-backend" \
  VENV_DIR="$root/app/abr-energy-frontend/node_modules" \
  LOCK_FILE="$root/abarenergy-deploy.lock" \
  LOG_FILE="$root/logs/deploy.log" \
  SMOKE_TEST_SCRIPT="$root/smoke-test.sh" \
  BACKUP_SCRIPT="${BACKUP_SCRIPT:-$root/backup.sh}" \
  MANIFEST_JSON_FILE="${MANIFEST_JSON_FILE:-}" \
  FULL_SNAPSHOT_MANIFEST_FILE="${FULL_SNAPSHOT_MANIFEST_FILE:-}" \
  MANIFEST_VERIFY_MODE="${MANIFEST_VERIFY_MODE:-auto}" \
  MANIFEST_SHA256_RAW_FILE="${MANIFEST_SHA256_RAW_FILE:-}" \
  MANIFEST_SHA256_LF_FILE="${MANIFEST_SHA256_LF_FILE:-}" \
  EXPECTED_BASE_COMMIT="${EXPECTED_BASE_COMMIT:-}" \
  MANIFEST_SHA256_FILE="${MANIFEST_SHA256_FILE-$root/valid.sha256}" \
  REQUIRE_MANIFEST="${REQUIRE_MANIFEST:-true}" \
  ALLOW_FRONTEND_ONLY_ROLLBACK="${ALLOW_FRONTEND_ONLY_ROLLBACK:-false}" \
  NGINX_SNIPPET_SRC="${NGINX_SNIPPET_SRC:-$root/src-nginx/snippets/abarenergy-security-headers.conf}" \
  NGINX_SITE_SRC="${NGINX_SITE_SRC:-$root/src-nginx/abarenergy.conf}" \
  NGINX_SNIPPET_DST="${NGINX_SNIPPET_DST:-$root/etc-nginx/snippets/abarenergy-security-headers.conf}" \
  NGINX_SITE_DST="${NGINX_SITE_DST:-$root/etc-nginx/sites-available/abarenergy}" \
  NGINX_SITE_ENABLED_LINK="${NGINX_SITE_ENABLED_LINK:-$root/etc-nginx/sites-enabled/abarenergy}" \
  SYNC_NGINX_CONFIG="${SYNC_NGINX_CONFIG:-auto}" \
  SYSTEMD_DIR="${SYSTEMD_DIR:-$root/etc-systemd}" \
  SYSTEMD_BE_UNIT_SRC="${SYSTEMD_BE_UNIT_SRC:-$root/src-units/abarenergy-backend.service}" \
  SYSTEMD_FE_UNIT_SRC="${SYSTEMD_FE_UNIT_SRC:-$root/src-units/abarenergy-frontend.service}" \
  SYNC_SYSTEMD_UNITS="${SYNC_SYSTEMD_UNITS:-auto}" \
  MOCK_STATE_DIR="$root/state" \
  SKIP_GIT_CHECKS=true \
  SKIP_BACKEND_STEPS="${SKIP_BACKEND_STEPS:-true}" \
  HEALTH_MAX_ATTEMPTS=2 \
  HEALTH_SLEEP_SECS=0 \
  MIN_FREE_MB="${MIN_FREE_MB:-10}" \
  KEEP_RELEASES="${KEEP_RELEASES:-5}" \
  bash "$DEPLOY_SCRIPT" "$@"
}

get_build_id() {
  local link="$1"
  if [[ -L "$link" ]]; then
    cat "$(readlink -f "$link")/.next/BUILD_ID" 2>/dev/null || echo "missing"
  elif [[ -e "$link" ]]; then
    echo "non-symlink"
  else
    echo "none"
  fi
}

echo "=== Running Phase 31 Isolated Deploy & Rollback Safety Tests ==="

# 0. Dry-run & secret non-leakage
echo "[Scenario 0] --dry-run (no mutations, no lock created)"
R0="$(setup_sandbox_env s0)"
run_deploy "$R0" --dry-run > "$R0/out.txt" 2>&1
assert_eq "dry-run exits 0" "$?" "0"
assert_eq "dry-run does not create current" "$(get_build_id "$R0/app/current")" "none"
assert_eq "dry-run does not create lock dir" "$([[ -e "$R0/abarenergy-deploy.lock.d" ]] && echo yes || echo no)" "no"
assert_eq "dry-run does not create deploy.log" "$([[ -e "$R0/logs/deploy.log" ]] && echo yes || echo no)" "no"

# 1. Fail before release (missing .env + low disk)
echo "[Scenario 1] Failure before release creation (low disk & missing .env)"
R1="$(setup_sandbox_env s1)"
set +e
MIN_FREE_MB=999999999 run_deploy "$R1" > "$R1/out.txt" 2>&1
rc=$?
set -e
assert_eq "low disk fails non-zero" "$([[ $rc -ne 0 ]] && echo ok || echo bad)" "ok"
assert_eq "no release dir left" "$(ls -A "$R1/app/releases" | wc -l | tr -d ' ')" "0"
rm -f "$R1/app/AbrEnergy/.env"
set +e
run_deploy "$R1" > "$R1/out2.txt" 2>&1
rc=$?
set -e
assert_eq "missing .env fails non-zero" "$([[ $rc -ne 0 ]] && echo ok || echo bad)" "ok"

# 2. Fail during build -> incomplete release cleaned up
echo "[Scenario 2] Failure during build (cleans up incomplete release)"
R2="$(setup_sandbox_env s2)"
set +e
MOCK_FAIL_STAGE=build run_deploy "$R2" > "$R2/out.txt" 2>&1
rc=$?
set -e
assert_eq "build failure exits non-zero" "$([[ $rc -ne 0 ]] && echo ok || echo bad)" "ok"
assert_eq "current untouched" "$(get_build_id "$R2/app/current")" "none"
assert_eq "incomplete release removed" "$(ls -A "$R2/app/releases" | wc -l | tr -d ' ')" "0"

# 3. Fail on symlink creation (current is a real directory)
echo "[Scenario 3] Failure when current is a real directory"
R3="$(setup_sandbox_env s3)"
mkdir -p "$R3/app/current"
set +e
run_deploy "$R3" > "$R3/out.txt" 2>&1
rc=$?
set -e
assert_eq "real dir current rejected" "$([[ $rc -ne 0 ]] && echo ok || echo bad)" "ok"
assert_eq "current remains non-symlink" "$(get_build_id "$R3/app/current")" "non-symlink"

# 4-9. Post-switch failures (all must auto-rollback to orig-build-0)
for pair in \
  "4:be_restart:Backend restart failure" \
  "5:fe_restart:Frontend restart failure" \
  "6:nginx_test:Nginx test failure" \
  "7:be_health:Backend health check failure" \
  "8:fe_health:Frontend health check failure" \
  "9:smoke:Smoke test failure"; do
  IFS=: read -r num stage desc <<< "$pair"
  echo "[Scenario $num] $desc -> auto-rollback"
  RS="$(setup_sandbox_env "s${num}")"
  set +e
  MOCK_FAIL_STAGE="$stage" MOCK_BUILD_ID="build-${num}" run_deploy "$RS" > "$RS/out.txt" 2>&1
  rc=$?
  set -e
  assert_eq "scenario $num exits non-zero" "$([[ $rc -ne 0 ]] && echo ok || echo bad)" "ok"
  if [[ "$stage" == "nginx_test" ]]; then
    assert_eq "scenario $num never switched current on nginx -t failure" "$(get_build_id "$RS/app/current")" "none"
    assert_eq "scenario $num never reloaded nginx on nginx -t failure" "$(grep -c 'reload nginx' "$RS/state/systemctl.log" 2>/dev/null || echo 0)" "0"
  else
    assert_eq "scenario $num reverts current to orig-build-0" "$(get_build_id "$RS/app/current")" "orig-build-0"
  fi
done

# 10. First deployment + manual --rollback
echo "[Scenario 10] First deployment then --rollback"
R10="$(setup_sandbox_env s10)"
MOCK_BUILD_ID="build-1" run_deploy "$R10" > "$R10/out1.txt" 2>&1
assert_eq "first deploy activates build-1" "$(get_build_id "$R10/app/current")" "build-1"
assert_eq "first deploy sets previous to orig-build-0" "$(get_build_id "$R10/app/previous")" "orig-build-0"
run_deploy "$R10" --rollback > "$R10/out2.txt" 2>&1
assert_eq "rollback restores orig-build-0" "$(get_build_id "$R10/app/current")" "orig-build-0"
assert_eq "rollback restores backend to original AbrEnergy" "$(readlink -f "$R10/app/current-backend")" "$(readlink -f "$R10/app/AbrEnergy")"

# 11. Second deployment + manual --rollback
echo "[Scenario 11] Second deployment then --rollback"
R11="$(setup_sandbox_env s11)"
MOCK_BUILD_ID="build-1" run_deploy "$R11" > "$R11/out1.txt" 2>&1
sleep 1
MOCK_BUILD_ID="build-2" run_deploy "$R11" > "$R11/out2.txt" 2>&1
assert_eq "second deploy activates build-2" "$(get_build_id "$R11/app/current")" "build-2"
assert_eq "second deploy sets previous to build-1" "$(get_build_id "$R11/app/previous")" "build-1"
run_deploy "$R11" --rollback > "$R11/out3.txt" 2>&1
assert_eq "rollback restores build-1" "$(get_build_id "$R11/app/current")" "build-1"
assert_eq "rollback sets previous to build-2" "$(get_build_id "$R11/app/previous")" "build-2"

# 12. Concurrent deployments (lock enforcement)
echo "[Scenario 12] Concurrent deployments blocked by lock"
R12="$(setup_sandbox_env s12)"
MOCK_FAIL_STAGE=build_sleep MOCK_BUILD_ID="build-c1" run_deploy "$R12" > "$R12/out1.txt" 2>&1 &
pid1=$!
sleep 1
set +e
MOCK_BUILD_ID="build-c2" run_deploy "$R12" > "$R12/out2.txt" 2>&1
rc2=$?
set -e
wait "$pid1"
assert_eq "concurrent deploy rejected" "$([[ $rc2 -ne 0 ]] && echo ok || echo bad)" "ok"
assert_eq "concurrent deploy error logged" "$(grep -q 'already in progress' "$R12/out2.txt" && echo yes || echo no)" "yes"
assert_eq "first deploy completed cleanly" "$(get_build_id "$R12/app/current")" "build-c1"

# 13. Abrupt SIGTERM after current symlink switch -> trap auto-rollback
echo "[Scenario 13] SIGTERM after current switch triggers auto-rollback"
R13="$(setup_sandbox_env s13)"
MOCK_BUILD_ID="build-1" run_deploy "$R13" > "$R13/out1.txt" 2>&1
sleep 1
set +e
MOCK_FAIL_STAGE=smoke_sleep MOCK_BUILD_ID="build-2" run_deploy "$R13" > "$R13/out2.txt" 2>&1 &
pid_sig=$!
for _ in $(seq 1 90); do
  [[ -f "$R13/state/smoke_started" ]] && break
  sleep 0.2
done
assert_eq "smoke_started reached before SIGTERM" "$([[ -f "$R13/state/smoke_started" ]] && echo yes || echo no)" "yes"
kill -TERM "$pid_sig" 2>/dev/null || true
wait "$pid_sig" 2>/dev/null || true
set -e
assert_eq "SIGTERM after switch reverts current to build-1" "$(get_build_id "$R13/app/current")" "build-1"
assert_eq "SIGTERM after switch reverts current-backend to release-1" "$([[ "$(readlink -f "$R13/app/current-backend")" == "$(dirname "$(readlink -f "$R13/app/current")")/backend" ]] && echo yes || echo no)" "yes"

# 14. Pruning protection & secret non-leakage
echo "[Scenario 14] Pruning protects current/previous & secrets not leaked"
R14="$(setup_sandbox_env s14)"
for i in 1 2 3 4; do
  KEEP_RELEASES=2 MOCK_BUILD_ID="build-p${i}" run_deploy "$R14" > "$R14/out${i}.txt" 2>&1
  sleep 1
done
assert_eq "pruning keeps 2 releases" "$(ls -1 "$R14/app/releases" | wc -l | tr -d ' ')" "2"
assert_eq "current still valid after prune" "$(get_build_id "$R14/app/current")" "build-p4"
assert_eq "previous still valid after prune" "$(get_build_id "$R14/app/previous")" "build-p3"
assert_eq "backend secret not in deploy.log" "$(grep -q 'SUPER_SECRET' "$R14/logs/deploy.log" && echo leaked || echo clean)" "clean"

# 15. Health check strict validation scenarios (301, invalid JSON, non-ok JSON, timeout, X-Forwarded-Proto header)
echo "[Scenario 15] Backend health check strict validation (301, bad JSON, non-ok JSON, timeout, XFP header)"
for pair in \
  "be_health_301:HTTP 301 rejected" \
  "be_health_bad_json:Invalid JSON rejected" \
  "be_health_not_ok:Non-ok JSON status rejected" \
  "be_health_timeout:Timeout rejected"; do
  IFS=: read -r stage desc <<< "$pair"
  RH="$(setup_sandbox_env "h_${stage}")"
  set +e
  MOCK_FAIL_STAGE="$stage" MOCK_BUILD_ID="build-h" run_deploy "$RH" > "$RH/out.txt" 2>&1
  rc=$?
  set -e
  assert_eq "$desc (exits non-zero)" "$([[ $rc -ne 0 ]] && echo ok || echo bad)" "ok"
  assert_eq "$desc (auto-rollbacks)" "$(get_build_id "$RH/app/current")" "orig-build-0"
  assert_eq "$desc (sent X-Forwarded-Proto: https)" "$(grep -q 'xfp=true' "$RH/state/curl.log" && echo yes || echo no)" "yes"
done

# 16. Smoke-test.sh origin health check scenarios (301 vs 200 ok vs bad JSON vs timeout)
echo "[Scenario 16] smoke-test.sh origin BE health check sends X-Forwarded-Proto and validates JSON"
PY_BIN="python3"
if ! command -v "$PY_BIN" >/dev/null 2>&1 || ! "$PY_BIN" -c 'import sys' >/dev/null 2>&1; then
  PY_BIN="python"
fi
RSM="$(setup_sandbox_env s_smoke)"
extract_smoke_fn() {
  "$PY_BIN" - "$SCRIPT_DIR/smoke-test.sh" <<'PY'
import pathlib, sys
src = pathlib.Path(sys.argv[1]).read_text(encoding='utf-8')
# Extract functions up to '# 1. Origin checks'
head = src.split('# 1. Origin checks', 1)[0]
print(head)
PY
}
SMOKE_LIB="$RSM/smoke_lib.sh"
extract_smoke_fn > "$SMOKE_LIB"
# 16a. 200 {"status":"ok"} with XFP header passes
out_ok="$(PATH="$RSM/bin:$PATH" MOCK_STATE_DIR="$RSM/state" bash -c "source '$SMOKE_LIB'; check_health_json 'BE' 'http://127.0.0.1:8000/api/v1/health/' 'X-Forwarded-Proto: https'")"
assert_eq "smoke health 200 ok passes" "$(echo "$out_ok" | grep -c '^\[PASS\]' || true)" "1"
# 16b. 301 fails
out_301="$(PATH="$RSM/bin:$PATH" MOCK_STATE_DIR="$RSM/state" MOCK_FAIL_STAGE=be_health_301 bash -c "source '$SMOKE_LIB'; check_health_json 'BE' 'http://127.0.0.1:8000/api/v1/health/' 'X-Forwarded-Proto: https'")"
assert_eq "smoke health 301 fails" "$(echo "$out_301" | grep -c '^\[FAIL\]' || true)" "1"
# 16c. bad JSON fails
out_bj="$(PATH="$RSM/bin:$PATH" MOCK_STATE_DIR="$RSM/state" MOCK_FAIL_STAGE=be_health_bad_json bash -c "source '$SMOKE_LIB'; check_health_json 'BE' 'http://127.0.0.1:8000/api/v1/health/' 'X-Forwarded-Proto: https'")"
assert_eq "smoke health bad JSON fails" "$(echo "$out_bj" | grep -c '^\[FAIL\]' || true)" "1"
# 16d. timeout fails
out_to="$(PATH="$RSM/bin:$PATH" MOCK_STATE_DIR="$RSM/state" MOCK_FAIL_STAGE=be_health_timeout bash -c "source '$SMOKE_LIB'; check_health_json 'BE' 'http://127.0.0.1:8000/api/v1/health/' 'X-Forwarded-Proto: https'")"
assert_eq "smoke health timeout fails" "$(echo "$out_to" | grep -c '^\[FAIL\]' || true)" "1"

# 17. Virtualenv dependency hash includes base.txt, production.txt, and recursive -r includes
echo "[Scenario 17] compute_requirements_hash detects changes in base.txt, production.txt, and nested includes"
RREQ="$(setup_sandbox_env s_req)"
REQ_LIB="$RREQ/req_lib.sh"
python3_lib() {
  "$PY_BIN" - "$DEPLOY_SCRIPT" <<'PY'
import pathlib, re, sys
src = pathlib.Path(sys.argv[1]).read_text(encoding='utf-8')
for fn in ('find_python_bin', 'compute_requirements_hash'):
    m = re.search(rf'({fn}\(\) \{{.*?\n\}})', src, re.S)
    assert m, f"{fn} not found"
    print(m.group(1))
PY
}
python3_lib > "$REQ_LIB"
mkdir -p "$RREQ/reqs"
printf 'django==5.2\n' > "$RREQ/reqs/base.txt"
printf -- '-r base.txt\nsentry-sdk==2.5\n' > "$RREQ/reqs/production.txt"
h1="$(bash -c "source '$REQ_LIB'; compute_requirements_hash '$RREQ/reqs/production.txt'")"
h1_again="$(bash -c "source '$REQ_LIB'; compute_requirements_hash '$RREQ/reqs/production.txt'")"
assert_eq "req hash deterministic" "$h1" "$h1_again"
printf 'django==5.2.1\n' > "$RREQ/reqs/base.txt"
h2="$(bash -c "source '$REQ_LIB'; compute_requirements_hash '$RREQ/reqs/production.txt'")"
assert_eq "base.txt change alters req hash" "$([[ "$h1" != "$h2" ]] && echo changed || echo same)" "changed"
printf -- '-r base.txt\n-r extra.txt\nsentry-sdk==2.5\n' > "$RREQ/reqs/production.txt"
printf 'gunicorn==23.0.0\n' > "$RREQ/reqs/extra.txt"
h3="$(bash -c "source '$REQ_LIB'; compute_requirements_hash '$RREQ/reqs/production.txt'")"
assert_eq "production.txt + extra.txt alters req hash" "$([[ "$h2" != "$h3" ]] && echo changed || echo same)" "changed"
printf 'gunicorn==23.1.0\n' > "$RREQ/reqs/extra.txt"
h4="$(bash -c "source '$REQ_LIB'; compute_requirements_hash '$RREQ/reqs/production.txt'")"
assert_eq "nested extra.txt change alters req hash" "$([[ "$h3" != "$h4" ]] && echo changed || echo same)" "changed"

# 18. Systemd unit cutover lifecycle & rollback on first deployment
echo "[Scenario 18] Systemd unit sync runs AFTER symlink switch, reloads before restart, and rolls back on failure"
setup_units() {
  local root="$1"
  mkdir -p "$root/etc-systemd" "$root/src-units" "$root/fakebin"
  printf '#!/usr/bin/env bash\nexit 0\n' > "$root/fakebin/gunicorn"
  printf '#!/usr/bin/env bash\nexit 0\n' > "$root/fakebin/npm"
  chmod +x "$root/fakebin/gunicorn" "$root/fakebin/npm"
  cat > "$root/etc-systemd/abarenergy-backend.service" <<EOF
[Service]
WorkingDirectory=$root/app/AbrEnergy
ExecStart=$root/fakebin/gunicorn config.wsgi:application
EOF
  cat > "$root/etc-systemd/abarenergy-frontend.service" <<EOF
[Service]
WorkingDirectory=$root/app/abr-energy-frontend
ExecStart=$root/fakebin/npm run start
EOF
  cat > "$root/src-units/abarenergy-backend.service" <<EOF
[Service]
WorkingDirectory=$root/app/current-backend
ExecStart=$root/fakebin/gunicorn config.wsgi:application
EOF
  cat > "$root/src-units/abarenergy-frontend.service" <<EOF
[Service]
WorkingDirectory=$root/app/current
ExecStart=$root/fakebin/npm run start
EOF
}

R18A="$(setup_sandbox_env s18a)"
setup_units "$R18A"
MOCK_BUILD_ID="build-u1" run_deploy "$R18A" > "$R18A/out.txt" 2>&1
assert_eq "unit sync succeeds on first deploy" "$?" "0"
assert_eq "backend unit updated to current-backend" "$(grep -q "WorkingDirectory=$R18A/app/current-backend" "$R18A/etc-systemd/abarenergy-backend.service" && echo yes || echo no)" "yes"
assert_eq "frontend unit updated to current" "$(grep -q "WorkingDirectory=$R18A/app/current$" "$R18A/etc-systemd/abarenergy-frontend.service" && echo yes || echo no)" "yes"
first_sc="$(head -n1 "$R18A/state/systemctl.log")"
assert_eq "daemon-reload runs BEFORE restart" "$first_sc" "daemon-reload "

R18B="$(setup_sandbox_env s18b)"
setup_units "$R18B"
set +e
MOCK_FAIL_STAGE=be_health_301 MOCK_BUILD_ID="build-u2" run_deploy "$R18B" > "$R18B/out.txt" 2>&1
rc=$?
set -e
assert_eq "first deploy fails when health returns 301" "$([[ $rc -ne 0 ]] && echo ok || echo bad)" "ok"
assert_eq "rollback restores old backend unit" "$(grep -q "WorkingDirectory=$R18B/app/AbrEnergy" "$R18B/etc-systemd/abarenergy-backend.service" && echo yes || echo no)" "yes"
assert_eq "rollback restores old frontend unit" "$(grep -q "WorkingDirectory=$R18B/app/abr-energy-frontend" "$R18B/etc-systemd/abarenergy-frontend.service" && echo yes || echo no)" "yes"
assert_eq "rollback restores current symlink to orig-build-0" "$(get_build_id "$R18B/app/current")" "orig-build-0"

R18C="$(setup_sandbox_env s18c)"
setup_units "$R18C"
set +e
MOCK_FAIL_STAGE=daemon_reload MOCK_BUILD_ID="build-u3" run_deploy "$R18C" > "$R18C/out.txt" 2>&1
rc=$?
set -e
assert_eq "daemon-reload failure exits non-zero" "$([[ $rc -ne 0 ]] && echo ok || echo bad)" "ok"
assert_eq "daemon-reload failure restores old backend unit" "$(grep -q "WorkingDirectory=$R18C/app/AbrEnergy" "$R18C/etc-systemd/abarenergy-backend.service" && echo yes || echo no)" "yes"
assert_eq "daemon-reload failure restores current symlink" "$(get_build_id "$R18C/app/current")" "orig-build-0"

# 19. Backup failure aborts BEFORE any release dir, Nginx, or symlink change
echo "[Scenario 19] Pre-deploy backup failure aborts before any changes"
R19="$(setup_sandbox_env s19)"
set +e
MOCK_FAIL_STAGE=backup_fail MOCK_BUILD_ID="build-b1" run_deploy "$R19" > "$R19/out.txt" 2>&1
rc=$?
set -e
assert_eq "backup failure exits non-zero" "$([[ $rc -ne 0 ]] && echo ok || echo bad)" "ok"
assert_eq "backup ran before release creation" "$(grep -c 'backup_run' "$R19/state/events.log" || echo 0)" "1"
assert_eq "no release dir created when backup fails" "$(ls -A "$R19/app/releases" | wc -l | tr -d ' ')" "0"
assert_eq "current untouched when backup fails" "$(get_build_id "$R19/app/current")" "none"

# 20-21. Nginx config staging, rollback on nginx -t failure, and full rollback on smoke failure
setup_nginx_sandbox() {
  local root="$1"
  mkdir -p "$root/src-nginx/snippets" "$root/etc-nginx/snippets" "$root/etc-nginx/sites-available" "$root/etc-nginx/sites-enabled"
  echo "NEW_SNIPPET_HEADERS" > "$root/src-nginx/snippets/abarenergy-security-headers.conf"
  echo "include /etc/nginx/snippets/abarenergy-security-headers.conf; # NEW_SITE" > "$root/src-nginx/abarenergy.conf"
  echo "OLD_SNIPPET" > "$root/etc-nginx/snippets/abarenergy-security-headers.conf"
  echo "OLD_SITE" > "$root/etc-nginx/sites-available/abarenergy"
  ln -s "$root/etc-nginx/sites-available/abarenergy" "$root/etc-nginx/sites-enabled/abarenergy"
}

echo "[Scenario 20] Staged Nginx config rolls back on nginx -t failure (no reload, no switch)"
R20="$(setup_sandbox_env s20)"
setup_nginx_sandbox "$R20"
set +e
MOCK_FAIL_STAGE=nginx_test MOCK_BUILD_ID="build-n1" run_deploy "$R20" > "$R20/out.txt" 2>&1
rc=$?
set -e
assert_eq "staged nginx -t fail exits non-zero" "$([[ $rc -ne 0 ]] && echo ok || echo bad)" "ok"
assert_eq "old snippet restored" "$(cat "$R20/etc-nginx/snippets/abarenergy-security-headers.conf")" "OLD_SNIPPET"
assert_eq "old site restored" "$(cat "$R20/etc-nginx/sites-available/abarenergy")" "OLD_SITE"
assert_eq "no nginx reload occurred" "$(grep -c 'reload nginx' "$R20/state/systemctl.log" 2>/dev/null || echo 0)" "0"
assert_eq "current symlink untouched" "$(get_build_id "$R20/app/current")" "none"

echo "[Scenario 21] Smoke failure rolls back systemd units + symlinks + Nginx config"
R21="$(setup_sandbox_env s21)"
setup_units "$R21"
setup_nginx_sandbox "$R21"
set +e
MOCK_FAIL_STAGE=smoke MOCK_BUILD_ID="build-n2" run_deploy "$R21" > "$R21/out.txt" 2>&1
rc=$?
set -e
assert_eq "smoke failure after full cutover exits non-zero" "$([[ $rc -ne 0 ]] && echo ok || echo bad)" "ok"
assert_eq "full rollback restores old snippet" "$(cat "$R21/etc-nginx/snippets/abarenergy-security-headers.conf")" "OLD_SNIPPET"
assert_eq "full rollback restores old site" "$(cat "$R21/etc-nginx/sites-available/abarenergy")" "OLD_SITE"
assert_eq "full rollback restores old backend unit" "$(grep -q "WorkingDirectory=$R21/app/AbrEnergy" "$R21/etc-systemd/abarenergy-backend.service" && echo yes || echo no)" "yes"
assert_eq "full rollback restores old frontend unit" "$(grep -q "WorkingDirectory=$R21/app/abr-energy-frontend" "$R21/etc-systemd/abarenergy-frontend.service" && echo yes || echo no)" "yes"
assert_eq "full rollback restores current symlink" "$(get_build_id "$R21/app/current")" "orig-build-0"
assert_eq "nginx reloaded twice (cutover + restore)" "$(grep -c 'reload nginx' "$R21/state/systemctl.log" 2>/dev/null || echo 0)" "2"

echo "[Scenario 22] MANIFEST_SHA256_FILE mismatch aborts before Nginx/symlink changes"
R22="$(setup_sandbox_env s22)"
setup_nginx_sandbox "$R22"
echo "0000000000000000000000000000000000000000000000000000000000000000  AbrEnergy/manage.py" > "$R22/bad.sha256"
set +e
MANIFEST_SHA256_FILE="$R22/bad.sha256" MOCK_BUILD_ID="build-m1" run_deploy "$R22" > "$R22/out.txt" 2>&1
rc=$?
set -e
assert_eq "bad manifest sha256 exits non-zero" "$([[ $rc -ne 0 ]] && echo ok || echo bad)" "ok"
assert_eq "nginx config untouched on bad manifest" "$(cat "$R22/etc-nginx/sites-available/abarenergy")" "OLD_SITE"
assert_eq "current symlink untouched on bad manifest" "$(get_build_id "$R22/app/current")" "none"

# 23. BLK-01: atomic_symlink failure during rollback does NOT abort reverting other symlink or Nginx
echo "[Scenario 23] BLK-01: Backend symlink failure during rollback still reverts FE + Nginx & reports ROLLBACK_INCOMPLETE"
R23="$(setup_sandbox_env s23)"
setup_units "$R23"
setup_nginx_sandbox "$R23"
cat > "$R23/smoke-test.sh" <<EOF
#!/usr/bin/env bash
rm -f "$R23/app/current-backend"
mkdir -p "$R23/app/current-backend"
exit 1
EOF
chmod +x "$R23/smoke-test.sh"
set +e
MOCK_BUILD_ID="build-r23" run_deploy "$R23" > "$R23/out.txt" 2>&1
rc=$?
set -e
assert_eq "partial rollback exits non-zero" "$([[ $rc -ne 0 ]] && echo ok || echo bad)" "ok"
assert_eq "partial rollback logs ROLLBACK_INCOMPLETE" "$(grep -q 'ROLLBACK_INCOMPLETE' "$R23/out.txt" && echo yes || echo no)" "yes"
assert_eq "FE still reverted despite BE symlink failure" "$(get_build_id "$R23/app/current")" "orig-build-0"
assert_eq "Nginx snippet still restored despite BE symlink failure" "$(cat "$R23/etc-nginx/snippets/abarenergy-security-headers.conf")" "OLD_SNIPPET"
assert_eq "Nginx site still restored despite BE symlink failure" "$(cat "$R23/etc-nginx/sites-available/abarenergy")" "OLD_SITE"
assert_eq "systemd units still restored despite BE symlink failure" "$(grep -q "WorkingDirectory=$R23/app/AbrEnergy" "$R23/etc-systemd/abarenergy-backend.service" && echo yes || echo no)" "yes"

# 24. BLK-01: Second SIGTERM during rollback_after_switch is ignored until rollback finishes
echo "[Scenario 24] BLK-01: Second SIGTERM mid-rollback does not abort Nginx/FE/BE restore"
R24="$(setup_sandbox_env s24)"
setup_units "$R24"
setup_nginx_sandbox "$R24"
set +e
MOCK_FAIL_STAGE=rollback_slow_sigterm MOCK_BUILD_ID="build-r24" run_deploy "$R24" > "$R24/out.txt" 2>&1 &
pid_r24=$!
for _ in $(seq 1 90); do
  [[ -f "$R24/state/smoke_started" ]] && break
  sleep 0.2
done
kill -TERM "$pid_r24" 2>/dev/null || true
for _ in $(seq 1 90); do
  [[ -f "$R24/state/rollback_restart_started" ]] && break
  sleep 0.1
done
# Send SECOND SIGTERM while rollback is actively running
kill -TERM "$pid_r24" 2>/dev/null || true
wait "$pid_r24"
rc=$?
set -e
assert_eq "double SIGTERM exits non-zero" "$([[ $rc -ne 0 ]] && echo ok || echo bad)" "ok"
assert_eq "double SIGTERM still reached rollback restart" "$([[ -f "$R24/state/rollback_restart_started" ]] && echo yes || echo no)" "yes"
assert_eq "double SIGTERM still restores FE to orig-build-0" "$(get_build_id "$R24/app/current")" "orig-build-0"
assert_eq "double SIGTERM still restores BE to AbrEnergy" "$(readlink -f "$R24/app/current-backend")" "$(readlink -f "$R24/app/AbrEnergy")"
assert_eq "double SIGTERM still restores Nginx snippet" "$(cat "$R24/etc-nginx/snippets/abarenergy-security-headers.conf")" "OLD_SNIPPET"
assert_eq "double SIGTERM still restores Nginx site" "$(cat "$R24/etc-nginx/sites-available/abarenergy")" "OLD_SITE"

# 25. BLK-02 / WRN-13: Empty or relative MANIFEST_SHA256_FILE rejected by default
echo "[Scenario 25] BLK-02 / WRN-13: Missing or relative MANIFEST_SHA256_FILE rejected"
R25="$(setup_sandbox_env s25)"
setup_nginx_sandbox "$R25"
set +e
MANIFEST_SHA256_FILE="" MOCK_BUILD_ID="build-m2" run_deploy "$R25" > "$R25/out_empty.txt" 2>&1
rc_empty=$?
MANIFEST_SHA256_FILE="relative/path.sha256" MOCK_BUILD_ID="build-m3" run_deploy "$R25" > "$R25/out_rel.txt" 2>&1
rc_rel=$?
set -e
assert_eq "empty manifest rejected (REQUIRE_MANIFEST=true)" "$([[ $rc_empty -ne 0 ]] && echo ok || echo bad)" "ok"
assert_eq "relative manifest rejected" "$([[ $rc_rel -ne 0 ]] && echo ok || echo bad)" "ok"
assert_eq "nginx untouched on missing manifest" "$(cat "$R25/etc-nginx/sites-available/abarenergy")" "OLD_SITE"

# 26. WRN-09: Manual --rollback rejects missing previous-backend unless explicitly allowed
echo "[Scenario 26] WRN-09: Manual --rollback fails on missing previous-backend (no false exit 0)"
R26="$(setup_sandbox_env s26)"
MOCK_BUILD_ID="build-1" run_deploy "$R26" > "$R26/out1.txt" 2>&1
rm -f "$R26/app/previous-backend"
set +e
run_deploy "$R26" --rollback > "$R26/out2.txt" 2>&1
rc_part=$?
set -e
assert_eq "manual rollback missing previous-backend exits non-zero" "$([[ $rc_part -ne 0 ]] && echo ok || echo bad)" "ok"
assert_eq "manual rollback logs ROLLBACK_INCOMPLETE" "$(grep -q 'ROLLBACK_INCOMPLETE' "$R26/out2.txt" && echo yes || echo no)" "yes"
assert_eq "FE untouched when partial manual rollback refused" "$(get_build_id "$R26/app/current")" "build-1"
ALLOW_FRONTEND_ONLY_ROLLBACK=true run_deploy "$R26" --rollback > "$R26/out3.txt" 2>&1
assert_eq "explicit ALLOW_FRONTEND_ONLY_ROLLBACK reverts FE" "$(get_build_id "$R26/app/current")" "orig-build-0"

# 27. WRN-10: daemon-reload failure during rollback is NOT silently swallowed
echo "[Scenario 27] WRN-10: daemon-reload failure during rollback reports ROLLBACK_INCOMPLETE"
R27B="$(setup_sandbox_env s27b)"
setup_units "$R27B"
setup_nginx_sandbox "$R27B"
cat > "$R27B/smoke-test.sh" <<EOF
#!/usr/bin/env bash
touch "$R27B/state/dr_once"
exit 1
EOF
chmod +x "$R27B/smoke-test.sh"
set +e
MOCK_FAIL_STAGE=daemon_reload_rollback MOCK_BUILD_ID="build-dr2" run_deploy "$R27B" > "$R27B/out.txt" 2>&1
rc_dr=$?
set -e
assert_eq "daemon-reload rollback failure exits non-zero" "$([[ $rc_dr -ne 0 ]] && echo ok || echo bad)" "ok"
assert_eq "daemon-reload rollback failure logged in ROLLBACK_INCOMPLETE" "$(grep -q 'daemon-reload failed during systemd unit rollback' "$R27B/out.txt" && echo yes || echo no)" "yes"
assert_eq "Nginx still restored despite daemon-reload rollback failure" "$(cat "$R27B/etc-nginx/sites-available/abarenergy")" "OLD_SITE"

# 28. WRN-12: Failed deploy after switch does NOT overwrite previous/previous-backend (R1 preserved)
echo "[Scenario 28] WRN-12: Post-switch failure preserves previous/previous-backend pointers to R1"
R28="$(setup_sandbox_env s28)"
MOCK_BUILD_ID="build-1" run_deploy "$R28" > "$R28/out1.txt" 2>&1
sleep 1
MOCK_BUILD_ID="build-2" run_deploy "$R28" > "$R28/out2.txt" 2>&1
sleep 1
set +e
MOCK_FAIL_STAGE=smoke MOCK_BUILD_ID="build-3" run_deploy "$R28" > "$R28/out3.txt" 2>&1
rc_28=$?
set -e
assert_eq "failed build-3 exits non-zero" "$([[ $rc_28 -ne 0 ]] && echo ok || echo bad)" "ok"
assert_eq "current reverted to build-2" "$(get_build_id "$R28/app/current")" "build-2"
assert_eq "previous still points to build-1 (not clobbered)" "$(get_build_id "$R28/app/previous")" "build-1"

# 29. WRN-14: Misconfigured sites-enabled symlink rejected before Nginx staging
echo "[Scenario 29] WRN-14: Wrong sites-enabled symlink target rejected cleanly"
R29="$(setup_sandbox_env s29)"
setup_nginx_sandbox "$R29"
rm -f "$R29/etc-nginx/sites-enabled/abarenergy"
ln -s "/etc/nginx/sites-available/other-site" "$R29/etc-nginx/sites-enabled/abarenergy"
set +e
MOCK_BUILD_ID="build-n29" run_deploy "$R29" > "$R29/out.txt" 2>&1
rc_29=$?
set -e
assert_eq "wrong sites-enabled symlink rejected" "$([[ $rc_29 -ne 0 ]] && echo ok || echo bad)" "ok"
assert_eq "old snippet untouched" "$(cat "$R29/etc-nginx/snippets/abarenergy-security-headers.conf")" "OLD_SNIPPET"
assert_eq "old site untouched" "$(cat "$R29/etc-nginx/sites-available/abarenergy")" "OLD_SITE"

# Helper to build a synthetic isolated snapshot + JSON manifest + companion raw/lf + full manifest
build_mock_snapshot() {
  local root="$1"
  local crlf_fe="${2:-false}"
  local snap="$root/snapshot"
  mkdir -p "$snap/AbrEnergy/requirements" "$snap/abr-energy-frontend/src/i18n" "$snap/deploy/scripts"
  printf '#!/usr/bin/env python3\nprint("clean-snap-be")\n' > "$snap/AbrEnergy/manage.py"
  printf 'django==5.2\n' > "$snap/AbrEnergy/requirements/production.txt"
  printf '{"name":"abr-energy-frontend","snapshot":"clean"}\n' > "$snap/abr-energy-frontend/package.json"
  if [[ "$crlf_fe" == "true" ]]; then
    printf 'export const clean = true;\r\n' > "$snap/abr-energy-frontend/src/i18n/localized-link.tsx"
  else
    printf 'export const clean = true;\n' > "$snap/abr-energy-frontend/src/i18n/localized-link.tsx"
  fi
  printf '# deploy marker\n' > "$snap/deploy/scripts/marker.sh"

  local snap_win="$snap"
  local out_win="$root"
  if command -v cygpath >/dev/null 2>&1; then
    snap_win="$(cygpath -w "$snap")"
    out_win="$(cygpath -w "$root")"
  fi
  "$PY_BIN" - "$snap_win" "$out_win" <<'PY'
import hashlib, json, pathlib, sys
snap = pathlib.Path(sys.argv[1])
out = pathlib.Path(sys.argv[2])
entries = []
full_files = []
raw_lines = []
lf_lines = []
for rel in [
    "AbrEnergy/manage.py",
    "AbrEnergy/requirements/production.txt",
    "abr-energy-frontend/package.json",
    "abr-energy-frontend/src/i18n/localized-link.tsx",
    "deploy/scripts/marker.sh",
]:
    p = snap / rel
    raw = p.read_bytes()
    lf = raw.replace(b"\r\n", b"\n")
    h_raw = hashlib.sha256(raw).hexdigest()
    h_lf = hashlib.sha256(lf).hexdigest()
    le = "crlf" if b"\r\n" in raw else "lf"
    entries.append({
        "path": rel,
        "line_ending": le,
        "size_bytes_raw": len(raw),
        "size_bytes_lf": len(lf),
        "sha256_raw": h_raw,
        "sha256_lf": h_lf,
    })
    full_files.append({
        "path": rel,
        "size_bytes": len(raw),
        "sha256": h_raw,
    })
    raw_lines.append(f"{h_raw}  {rel}")
    lf_lines.append(f"{h_lf}  {rel}")

base = "131cb3954d40397f53e0e67d94a057e50c42971c"
(out / "manifest-r4.json").write_text(json.dumps({
    "manifest_version": "phase31-r4-test",
    "base_commit": base,
    "unified_snapshot_entries": entries,
}, indent=2) + "\n", encoding="utf-8")
(out / "full-manifest-r4.json").write_text(json.dumps({
    "manifest_version": "full-snapshot-r4-test",
    "base_commit": base,
    "files": full_files,
}, indent=2) + "\n", encoding="utf-8")
(out / "raw.sha256").write_text("\n".join(raw_lines) + "\n", encoding="utf-8")
(out / "lf.sha256").write_text("\n".join(lf_lines) + "\n", encoding="utf-8")
PY
}

# 30. P0-7: Independent SNAPSHOT_SRC_DIR leaves Production checkout (VPS-only files) 100% untouched
echo "[Scenario 30] P0-7: Isolated SNAPSHOT_SRC_DIR preserves VPS-only files in APP_ROOT"
R30="$(setup_sandbox_env s30)"
build_mock_snapshot "$R30" false
# Seed VPS-only dirty/untracked files inside APP_ROOT
mkdir -p "$R30/app/abr-energy-frontend/src/components/shared"
echo "VPS_LOCALIZED_LINK_HOTFIX" > "$R30/app/abr-energy-frontend/src/components/shared/LocalizedLink.tsx"
echo "VPS_MIDDLEWARE_BAK" > "$R30/app/abr-energy-frontend/src/middleware.ts.bak"
echo "VPS_ONLY_MODIFIED_BE" > "$R30/app/AbrEnergy/vps_only_marker.txt"
hash_ll_before="$(sha256sum "$R30/app/abr-energy-frontend/src/components/shared/LocalizedLink.tsx" | awk '{print $1}')"
hash_mw_before="$(sha256sum "$R30/app/abr-energy-frontend/src/middleware.ts.bak" | awk '{print $1}')"
hash_be_before="$(sha256sum "$R30/app/AbrEnergy/vps_only_marker.txt" | awk '{print $1}')"

SNAPSHOT_SRC_DIR="$R30/snapshot" \
MANIFEST_JSON_FILE="$R30/manifest-r4.json" \
FULL_SNAPSHOT_MANIFEST_FILE="$R30/full-manifest-r4.json" \
MANIFEST_SHA256_RAW_FILE="$R30/raw.sha256" \
MANIFEST_SHA256_LF_FILE="$R30/lf.sha256" \
MANIFEST_SHA256_FILE="" \
MOCK_BUILD_ID="build-iso-30" \
run_deploy "$R30" > "$R30/out.txt" 2>&1
assert_eq "isolated snapshot deploy exits 0" "$?" "0"
assert_eq "VPS LocalizedLink.tsx untouched" "$(sha256sum "$R30/app/abr-energy-frontend/src/components/shared/LocalizedLink.tsx" | awk '{print $1}')" "$hash_ll_before"
assert_eq "VPS middleware.ts.bak untouched" "$(sha256sum "$R30/app/abr-energy-frontend/src/middleware.ts.bak" | awk '{print $1}')" "$hash_mw_before"
assert_eq "VPS backend marker untouched" "$(sha256sum "$R30/app/AbrEnergy/vps_only_marker.txt" | awk '{print $1}')" "$hash_be_before"
assert_eq "deployed FE came from snapshot (clean)" "$(grep -q '"snapshot":"clean"' "$(readlink -f "$R30/app/current")/package.json" && echo yes || echo no)" "yes"
assert_eq "deployed FE excludes VPS LocalizedLink.tsx" "$([[ -e "$(readlink -f "$R30/app/current")/src/components/shared/LocalizedLink.tsx" ]] && echo leaked || echo clean)" "clean"
assert_eq "deployed BE came from snapshot" "$(grep -q 'clean-snap-be' "$(readlink -f "$R30/app/current-backend")/manage.py" && echo yes || echo no)" "yes"
assert_eq "APP_ROOT/AbrEnergy/.venv NOT mutated" "$([[ -e "$R30/app/AbrEnergy/.venv" ]] && echo mutated || echo clean)" "clean"

# Setting SNAPSHOT_SRC_DIR == APP_ROOT must be refused by default
set +e
SNAPSHOT_SRC_DIR="$R30/app" \
MANIFEST_JSON_FILE="$R30/manifest-r4.json" \
MANIFEST_SHA256_FILE="" \
run_deploy "$R30" --dry-run > "$R30/out_same.txt" 2>&1
rc_same=$?
set -e
assert_eq "SNAPSHOT_SRC_DIR == APP_ROOT rejected" "$([[ $rc_same -ne 0 ]] && echo ok || echo bad)" "ok"

# 31. P0-5 & P0-6: Real JSON + Raw/LF validation BEFORE backup/mutations & strict --dry-run
echo "[Scenario 31] P0-5/P0-6: Manifest JSON + Raw/LF checked BEFORE backup & strict --dry-run"
R31="$(setup_sandbox_env s31)"
build_mock_snapshot "$R31" true
# 31a. LF mode rejects CRLF file BEFORE backup runs
set +e
SNAPSHOT_SRC_DIR="$R31/snapshot" \
MANIFEST_JSON_FILE="$R31/manifest-r4.json" \
MANIFEST_VERIFY_MODE=lf \
MANIFEST_SHA256_FILE="" \
run_deploy "$R31" > "$R31/out_lf_fail.txt" 2>&1
rc_31a=$?
set -e
assert_eq "LF mode rejects CRLF snapshot" "$([[ $rc_31a -ne 0 ]] && echo ok || echo bad)" "ok"
assert_eq "backup did NOT run on pre-flight manifest failure" "$([[ -e "$R31/state/events.log" ]] && grep -c 'backup_run' "$R31/state/events.log" || echo 0)" "0"
assert_eq "no release dir created on pre-flight manifest failure" "$(ls -A "$R31/app/releases" | wc -l | tr -d ' ')" "0"

# 31b. RAW mode accepts CRLF snapshot whose raw + normalized LF both match manifest
SNAPSHOT_SRC_DIR="$R31/snapshot" \
MANIFEST_JSON_FILE="$R31/manifest-r4.json" \
MANIFEST_VERIFY_MODE=raw \
MANIFEST_SHA256_RAW_FILE="$R31/raw.sha256" \
MANIFEST_SHA256_LF_FILE="$R31/lf.sha256" \
MANIFEST_SHA256_FILE="" \
run_deploy "$R31" --dry-run > "$R31/out_raw_dry.txt" 2>&1
assert_eq "RAW mode --dry-run succeeds on matching CRLF+LF" "$?" "0"

# 31c. Strict --dry-run exits non-zero when manifest is missing
set +e
MANIFEST_JSON_FILE="" MANIFEST_SHA256_FILE="" REQUIRE_MANIFEST=true run_deploy "$R31" --dry-run > "$R31/out_dry_miss.txt" 2>&1
rc_31c=$?
set -e
assert_eq "strict --dry-run rejects missing manifest" "$([[ $rc_31c -ne 0 ]] && echo ok || echo bad)" "ok"

# 31d. Extra unmanifested file inside SNAPSHOT_SRC_DIR is rejected when FULL_SNAPSHOT_MANIFEST_FILE is set
echo "extra-vps-junk" > "$R31/snapshot/abr-energy-frontend/src/extra_vps_only.tsx"
set +e
SNAPSHOT_SRC_DIR="$R31/snapshot" \
MANIFEST_JSON_FILE="$R31/manifest-r4.json" \
FULL_SNAPSHOT_MANIFEST_FILE="$R31/full-manifest-r4.json" \
MANIFEST_VERIFY_MODE=auto \
MANIFEST_SHA256_FILE="" \
run_deploy "$R31" > "$R31/out_extra.txt" 2>&1
rc_31d=$?
set -e
assert_eq "extra unmanifested file rejected before backup" "$([[ $rc_31d -ne 0 ]] && echo ok || echo bad)" "ok"
assert_eq "backup still 0 after extra-file rejection" "$([[ -e "$R31/state/events.log" ]] && grep -c 'backup_run' "$R31/state/events.log" || echo 0)" "0"

# 31e. Companion .sha256 mismatch rejected
rm -f "$R31/snapshot/abr-energy-frontend/src/extra_vps_only.tsx"
echo "0000000000000000000000000000000000000000000000000000000000000000  AbrEnergy/manage.py" > "$R31/bad_lf.sha256"
set +e
SNAPSHOT_SRC_DIR="$R31/snapshot" \
MANIFEST_JSON_FILE="$R31/manifest-r4.json" \
MANIFEST_SHA256_LF_FILE="$R31/bad_lf.sha256" \
MANIFEST_SHA256_FILE="" \
run_deploy "$R31" > "$R31/out_bad_comp.txt" 2>&1
rc_31e=$?
set -e
assert_eq "companion LF sha256 mismatch rejected" "$([[ $rc_31e -ne 0 ]] && echo ok || echo bad)" "ok"

# 32. WRN-06: Safe .env.production parsing (NO shell execution, allowlist, inline comment trim)
echo "[Scenario 32] WRN-06: Safe .env.production parser blocks shell exec & trims inline comments"
R32="$(setup_sandbox_env s32)"
build_mock_snapshot "$R32" false
cat > "$R32/app/abr-energy-frontend/.env.production" <<EOF
NEXT_PUBLIC_SITE_URL='https://abarenergy.com/\$(touch $R32/state/pwned_fe)'
NEXT_PUBLIC_API_URL=https://abarenergy.com/api/v1 # inline comment
DANGEROUS_KEY=\$(touch $R32/state/pwned_key)
PATH=/evil/path
EOF
cat > "$R32/bin/npm" <<'EOF'
#!/usr/bin/env bash
if [[ "${1:-}" == "run" && "${2:-}" == "build" ]]; then
  printf 'API=%s\nSITE=%s\nDANGER=%s\n' "${NEXT_PUBLIC_API_URL:-}" "${NEXT_PUBLIC_SITE_URL:-}" "${DANGEROUS_KEY:-unset}" > "$MOCK_STATE_DIR/fe_env_seen.txt"
  mkdir -p .next/static
  echo "${MOCK_BUILD_ID:-build-env32}" > .next/BUILD_ID
fi
exit 0
EOF
chmod +x "$R32/bin/npm"
SNAPSHOT_SRC_DIR="$R32/snapshot" \
MANIFEST_JSON_FILE="$R32/manifest-r4.json" \
MANIFEST_SHA256_FILE="" \
run_deploy "$R32" > "$R32/out.txt" 2>&1
assert_eq "safe frontend env deploy exits 0" "$?" "0"
assert_eq "no shell exec in quoted NEXT_PUBLIC value" "$([[ -e "$R32/state/pwned_fe" ]] && echo PWNED || echo safe)" "safe"
assert_eq "no shell exec in disallowed key" "$([[ -e "$R32/state/pwned_key" ]] && echo PWNED || echo safe)" "safe"
assert_eq "disallowed key not exported" "$(grep -q '^DANGER=unset$' "$R32/state/fe_env_seen.txt" && echo yes || echo no)" "yes"
assert_eq "inline comment trimmed from NEXT_PUBLIC_API_URL" "$(grep -q '^API=https://abarenergy.com/api/v1$' "$R32/state/fe_env_seen.txt" && echo yes || echo no)" "yes"

# 33. Mock Backend Steps (SKIP_BACKEND_STEPS=false) with isolated SNAPSHOT_SRC_DIR
echo "[Scenario 33] Full Backend steps (venv staging, pip, check, collectstatic, migrate) with mocks"
R33="$(setup_sandbox_env s33)"
build_mock_snapshot "$R33" false
setup_nginx_sandbox "$R33"
cat > "$R33/bin/python3" <<'EOF'
#!/usr/bin/env bash
if [[ "${1:-}" == "--version" ]]; then
  echo "Python 3.12.0"
  exit 0
fi
if [[ "${1:-}" == "-m" && "${2:-}" == "venv" ]]; then
  dest="${3:-}"
  echo "venv_create:$dest" >> "$MOCK_STATE_DIR/backend.log"
  mkdir -p "$dest/bin"
  cat > "$dest/bin/pip" <<'PIP'
#!/usr/bin/env bash
echo "pip:$*" >> "$MOCK_STATE_DIR/backend.log"
exit 0
PIP
  cat > "$dest/bin/python" <<'PYBIN'
#!/usr/bin/env bash
if [[ "${1:-}" == "manage.py" ]]; then
  echo "manage:$*" >> "$MOCK_STATE_DIR/backend.log"
  exit 0
fi
if command -v python >/dev/null 2>&1; then
  exec python "$@"
fi
exit 1
PYBIN
  chmod +x "$dest/bin/pip" "$dest/bin/python"
  exit 0
fi
if command -v python >/dev/null 2>&1; then
  exec python "$@"
fi
exit 1
EOF
chmod +x "$R33/bin/python3"
# Log nginx -t order into backend.log too
cat > "$R33/bin/nginx" <<'EOF'
#!/usr/bin/env bash
echo "nginx:$*" >> "$MOCK_STATE_DIR/backend.log"
exit 0
EOF
chmod +x "$R33/bin/nginx"

SNAPSHOT_SRC_DIR="$R33/snapshot" \
MANIFEST_JSON_FILE="$R33/manifest-r4.json" \
MANIFEST_SHA256_FILE="" \
SKIP_BACKEND_STEPS=false \
MOCK_BUILD_ID="build-be33-1" \
run_deploy "$R33" --migrate > "$R33/out1.txt" 2>&1
assert_eq "backend mock deploy --migrate exits 0" "$?" "0"
assert_eq "venv created via .tmp staging dir" "$(grep -c 'venv_create:.*\.tmp\.' "$R33/state/backend.log" || echo 0)" "1"
assert_eq "no .tmp venv left behind" "$(find "$R33/app/venvs" -name '*.tmp*' 2>/dev/null | wc -l | tr -d ' ')" "0"
assert_eq "pip install & check ran" "$(grep -c 'pip:install -r ' "$R33/state/backend.log" || echo 0):$(grep -c 'pip:check' "$R33/state/backend.log" || echo 0)" "1:1"
assert_eq "manage check --deploy ran" "$(grep -c 'manage:manage.py check --deploy' "$R33/state/backend.log" || echo 0)" "1"
line_nginx_t="$(grep -n '^nginx:-t$' "$R33/state/backend.log" | head -n1 | cut -d: -f1)"
line_cs="$(grep -n 'manage:manage.py collectstatic' "$R33/state/backend.log" | head -n1 | cut -d: -f1)"
line_mig="$(grep -n 'manage:manage.py migrate --noinput' "$R33/state/backend.log" | head -n1 | cut -d: -f1)"
assert_eq "nginx -t runs BEFORE collectstatic & migrate" "$([[ -n "$line_nginx_t" && -n "$line_cs" && -n "$line_mig" && "$line_nginx_t" -lt "$line_cs" && "$line_cs" -lt "$line_mig" ]] && echo yes || echo no)" "yes"
assert_eq "release .env symlink points to Production APP_ROOT" "$(readlink -f "$(readlink -f "$R33/app/current-backend")/.env")" "$(readlink -f "$R33/app/AbrEnergy/.env")"
assert_eq "release media symlink points to Production APP_ROOT" "$(readlink -f "$(readlink -f "$R33/app/current-backend")/media")" "$(readlink -f "$R33/app/AbrEnergy/media")"
assert_eq "live APP_ROOT/AbrEnergy/.venv NOT created" "$([[ -e "$R33/app/AbrEnergy/.venv" ]] && echo mutated || echo clean)" "clean"

# Second deploy with same requirements.txt reuses immutable venv
sleep 1
SNAPSHOT_SRC_DIR="$R33/snapshot" \
MANIFEST_JSON_FILE="$R33/manifest-r4.json" \
MANIFEST_SHA256_FILE="" \
SKIP_BACKEND_STEPS=false \
MOCK_BUILD_ID="build-be33-2" \
run_deploy "$R33" > "$R33/out2.txt" 2>&1
assert_eq "second backend deploy exits 0" "$?" "0"
assert_eq "immutable venv reused (still 1 venv_create)" "$(grep -c 'venv_create:' "$R33/state/backend.log" || echo 0)" "1"

# 34. Manual --rollback split-brain prevention
echo "[Scenario 34] Manual --rollback prevents split-brain when FE restart fails"
R34="$(setup_sandbox_env s34)"
MOCK_BUILD_ID="build-1" run_deploy "$R34" > "$R34/out1.txt" 2>&1
sleep 1
MOCK_BUILD_ID="build-2" run_deploy "$R34" > "$R34/out2.txt" 2>&1
be_before="$(readlink -f "$R34/app/current-backend")"
prev_fe_before="$(get_build_id "$R34/app/previous")"
set +e
MOCK_FAIL_STAGE=fe_restart run_deploy "$R34" --rollback > "$R34/out3.txt" 2>&1
rc_34=$?
set -e
assert_eq "manual rollback exits non-zero on FE restart failure" "$([[ $rc_34 -ne 0 ]] && echo ok || echo bad)" "ok"
assert_eq "BE reverted back to build-2 (no split-brain)" "$(readlink -f "$R34/app/current-backend")" "$be_before"
assert_eq "previous FE pointer NOT rotated" "$(get_build_id "$R34/app/previous")" "$prev_fe_before"

echo "=== Summary: PASS=$PASS FAIL=$FAIL ==="
[[ "$FAIL" -eq 0 ]]
