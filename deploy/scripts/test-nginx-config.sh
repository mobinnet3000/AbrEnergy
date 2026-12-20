#!/usr/bin/env bash
# ==============================================================================
# AbarEnergy Nginx Structural Audit & Mock Installer Safety Test Suite
# Runs 100% locally in a temporary sandbox without touching /etc/nginx.
# ==============================================================================
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
NGINX_DIR="$(cd "$SCRIPT_DIR/../nginx" && pwd)"
SITE_CONF="$NGINX_DIR/abarenergy.conf"
SNIPPET_CONF="$NGINX_DIR/snippets/abarenergy-security-headers.conf"
INSTALL_SCRIPT="$SCRIPT_DIR/install-nginx-config.sh"

SANDBOX="$(mktemp -d)"
trap 'rm -rf "$SANDBOX"' EXIT

PASS=0
FAIL=0

assert_eq() {
  local label="$1" actual="$2" expected="$3"
  if [[ "$actual" == "$expected" ]]; then
    echo "  [PASS] $label (got: $actual)"
    PASS=$((PASS + 1))
  else
    echo "  [FAIL] $label (expected: '$expected', got: '$actual')"
    FAIL=$((FAIL + 1))
  fi
}

echo "=== Running Phase 31 Nginx Structural & Mock Install Tests ==="

# 1. Structural checks via python3/python
echo "[Structural] Auditing abarenergy.conf & security headers snippet"
PY_BIN="python3"
if ! command -v "$PY_BIN" >/dev/null 2>&1 || ! "$PY_BIN" -c 'import sys' >/dev/null 2>&1; then
  PY_BIN="python"
fi
"$PY_BIN" - "$SITE_CONF" "$SNIPPET_CONF" <<'PY'
import pathlib, re, sys

site_text = pathlib.Path(sys.argv[1]).read_text(encoding='utf-8')
snip_text = pathlib.Path(sys.argv[2]).read_text(encoding='utf-8')

errors = []
checks = 0

def check(label, cond, detail=""):
    global checks
    checks += 1
    if cond:
        print(f"  [PASS] {label}")
    else:
        print(f"  [FAIL] {label}: {detail}")
        errors.append(label)

# Strip comments for structural parsing
def strip_comments(t):
    return "\n".join(l.split("#", 1)[0] for l in t.splitlines())

clean_site = strip_comments(site_text)

# Brace balance
check("Balanced braces", clean_site.count("{") == clean_site.count("}"),
      f"{{={clean_site.count('{')} }}={clean_site.count('}')}")

# Security snippet headers
for hdr in ("X-Frame-Options", "X-Content-Type-Options", "Referrer-Policy", "Strict-Transport-Security"):
    check(f"Snippet defines {hdr} always", re.search(rf"add_header\s+{hdr}\b.*\balways;", snip_text) is not None)

# Required locations
for loc in (
    "location /static/",
    "location ~* ^/media/.*",
    "location /media/",
    "location ~ ^/api/v1/(auth|users|admin|notifications|calculator/history|calculator/pdf)/",
    "location /api/",
    "location /admin/",
    "location /_next/static/",
    "location / {",
):
    check(f"Contains {loc}", loc in clean_site)

# TLS, HTTP/2 (Nginx 1.24.0), server_tokens, and canonical redirects
check("TLSv1.2 TLSv1.3 enforced", "ssl_protocols TLSv1.2 TLSv1.3;" in clean_site)
check("Nginx 1.24 HTTP/2 listen syntax used", "listen 443 ssl http2;" in clean_site and "listen [::]:443 ssl http2;" in clean_site)
check("Modern http2 on; directive NOT used (incompatible with 1.24.0)", re.search(r"^\s*http2\s+on\s*;", clean_site, re.M) is None)
check("server_tokens off enforced", clean_site.count("server_tokens off;") >= 2)
check("www -> apex 301 redirect present", "if ($host = www.abarenergy.com)" in clean_site and "return 301 https://abarenergy.com$request_uri;" in clean_site)
check("HTTP -> HTTPS canonical redirect", "return 301 https://abarenergy.com$request_uri;" in clean_site)

# HSTS must ONLY appear on HTTPS server block, never HTTP (port 80)
server_blocks = re.split(r"(?m)^server\s*\{", clean_site)[1:]
check("Has 2 server blocks (HTTP + HTTPS)", len(server_blocks) == 2, f"got {len(server_blocks)}")
if len(server_blocks) == 2:
    http_block, https_block = server_blocks
    check("HTTP (port 80) does NOT include security/HSTS snippet", "abarenergy-security-headers.conf" not in http_block and "Strict-Transport-Security" not in http_block)
    check("HTTPS (port 443) includes security/HSTS snippet", "include /etc/nginx/snippets/abarenergy-security-headers.conf;" in https_block)

# Every location block that defines add_header must include the security snippet OR explicitly emit all 4 headers with always
# Parse top-level location blocks inside server blocks
loc_blocks = []
lines = clean_site.splitlines()
i = 0
while i < len(lines):
    line = lines[i].strip()
    if line.startswith("location ") and line.endswith("{"):
        header = line
        depth = line.count("{") - line.count("}")
        body_lines = []
        i += 1
        while i < len(lines) and depth > 0:
            l = lines[i]
            depth += l.count("{") - l.count("}")
            if depth > 0:
                body_lines.append(l)
            i += 1
        loc_blocks.append((header, "\n".join(body_lines)))
        continue
    i += 1

check("Parsed >= 9 location blocks", len(loc_blocks) >= 9, f"got {len(loc_blocks)}")
REQUIRED_HDRS = ("X-Frame-Options", "X-Content-Type-Options", "Referrer-Policy", "Strict-Transport-Security")
for header, body in loc_blocks:
    if "add_header " in body:
        has_snippet = "include /etc/nginx/snippets/abarenergy-security-headers.conf;" in body
        has_explicit_all = all(re.search(rf"add_header\s+{h}\b.*\balways;", body) for h in REQUIRED_HDRS)
        check(f"Header inheritance preserved in {header}", has_snippet or has_explicit_all,
              "missing snippet include or explicit 4 security headers with always")
        check(f"No expires directive duplicating Cache-Control in {header}",
              re.search(r"^\s*expires\s+", body, re.M) is None,
              "remove expires when setting add_header Cache-Control explicitly")
    if "proxy_pass http://abarenergy_backend" in body:
        for h in REQUIRED_HDRS:
            check(f"Django upstream header deduplicated ({h}) in {header}",
                  f"proxy_hide_header {h};" in body,
                  f"missing proxy_hide_header {h};")
        check(f"Django Cache-Control deduplicated in {header}",
              "proxy_hide_header Cache-Control;" in body,
              "missing proxy_hide_header Cache-Control;")
    if header.strip() == "location /admin/ {":
        check("/admin/ preserves Referrer-Policy same-origin",
              'add_header Referrer-Policy "same-origin" always;' in body)
        check("/admin/ does NOT include conflicting strict-origin snippet",
              "abarenergy-security-headers.conf" not in body)
    if header.strip() == "location /media/ {":
        check("/media/ uses root + try_files $uri =404 (no alias+try_files bug)",
              "root /opt/abarenergy/AbrEnergy;" in body and "try_files $uri =404;" in body and "alias " not in body)
        check("/media/ disables autoindex", "autoindex off;" in body)
    if header.strip() in ("location /static/ {", "location /_next/static/ {"):
        check(f"{header} emits public, immutable Cache-Control WITHOUT always (WRN-01)",
              "public" in body and "immutable" in body and re.search(r"add_header\s+Cache-Control\s+.*\balways;", body) is None)
    if header.strip() == "location /media/ {":
        check("/media/ omits always on Cache-Control (WRN-01)",
              re.search(r"add_header\s+Cache-Control\s+.*\balways;", body) is None)
    if header.strip() == "location / {" and "proxy_pass http://abarenergy_frontend" in body:
        check("location / preserves upstream Cache-Control via $abarenergy_public_cc without always (WRN-02)",
              "$abarenergy_public_cc" in body and re.search(r"add_header\s+Cache-Control\s+.*\balways;", body) is None)
    if "proxy_pass http://abarenergy_backend" in body or (
        "proxy_pass http://abarenergy_frontend" in body and "/_next/static/" not in header
    ):
        check(f"X-Forwarded-Proto set in {header}",
              "proxy_set_header X-Forwarded-Proto $scheme;" in body,
              "missing X-Forwarded-Proto")

# WRN-02 & WRN-03 checks
check("Top-level map $upstream_http_cache_control defined (WRN-02)",
      "map $upstream_http_cache_control $abarenergy_public_cc" in clean_site)
check("Explicit location = /admin redirects to /admin/ (WRN-02)",
      "location = /admin {" in clean_site and "return 301 https://abarenergy.com/admin/;" in clean_site)
media_block_rx = re.search(r"location\s+~\*\s+(\^/media/\.\*[^\s{]+)\s*\{", clean_site)
check("/media/ block regex exists (WRN-03)", media_block_rx is not None)
if media_block_rx:
    mrx = re.compile(media_block_rx.group(1), re.I)
    for bad_path in ("/media/evil.php", "/media/x.html", "/media/xss.svg", "/media/xss.svgz", "/media/feed.xml", "/media/a.js", "/media/b.mjs"):
        check(f"/media/ blocks {bad_path}", mrx.search(bad_path) is not None)
    for good_path in ("/media/products/a.png", "/media/docs/brochure.pdf", "/media/p/photo.jpg"):
        check(f"/media/ allows {good_path}", mrx.search(good_path) is None)

# Verify Django /admin/ is NOT captured by Next.js private routes regex (case-insensitive ~*)
priv_matches = [ln for ln in clean_site.splitlines() if "dashboard|login|register" in ln]
check("Private Next.js route regex exists", len(priv_matches) == 1)
if priv_matches:
    rx_match = re.search(r"location\s+~\*\s+(\S+)\s*\{", priv_matches[0])
    check("Private Next.js route regex is case-insensitive (~*)", rx_match is not None)
    if rx_match:
        rx = re.compile(rx_match.group(1), re.I)
        check("/admin/ NOT matched by Next.js private regex", rx.search("/admin/") is None)
        check("/fa/admin matched by Next.js private regex", rx.search("/fa/admin") is not None)
        check("/FA/admin matched by Next.js private regex (WRN-02)", rx.search("/FA/admin") is not None)
        check("/en/dashboard matched by Next.js private regex", rx.search("/en/dashboard") is not None)

if errors:
    print(f"Structural audit FAILED ({len(errors)} failures / {checks} checks)")
    sys.exit(1)
print(f"Structural audit PASSED ({checks}/{checks} checks)")
PY

# 2. Mock installer tests
setup_mock() {
  local name="$1"
  local root="$SANDBOX/$name"
  mkdir -p "$root/bin" "$root/etc/nginx/snippets" "$root/etc/nginx/sites-available" "$root/etc/nginx/sites-enabled" "$root/state"
  echo "OLD_SNIPPET" > "$root/etc/nginx/snippets/abarenergy-security-headers.conf"
  echo "OLD_SITE" > "$root/etc/nginx/sites-available/abarenergy"
  ln -s "$root/etc/nginx/sites-available/abarenergy" "$root/etc/nginx/sites-enabled/abarenergy"

  cat > "$root/bin/nginx" <<'EOF'
#!/usr/bin/env bash
echo "nginx $*" >> "$MOCK_STATE_DIR/calls.log"
# Verify snippet exists whenever nginx -t is called
if [[ ! -f "$MOCK_SNIPPET_DST" ]]; then
  echo "nginx: snippet missing at test time!" >&2
  exit 1
fi
if [[ "${MOCK_NGINX_FAIL:-}" == "test" ]]; then
  echo "nginx: configuration test failed" >&2
  exit 1
fi
exit 0
EOF

  cat > "$root/bin/systemctl" <<'EOF'
#!/usr/bin/env bash
echo "systemctl $*" >> "$MOCK_STATE_DIR/calls.log"
if [[ "${MOCK_NGINX_FAIL:-}" == "reload" && "${1:-}" == "reload" ]]; then
  exit 1
fi
exit 0
EOF

  chmod +x "$root/bin/"*
  echo "$root"
}

run_install() {
  local root="$1"; shift
  PATH="$root/bin:$PATH" \
  SNIPPET_SRC="$SNIPPET_CONF" \
  SITE_SRC="$SITE_CONF" \
  SNIPPET_DST="$root/etc/nginx/snippets/abarenergy-security-headers.conf" \
  SITE_DST="$root/etc/nginx/sites-available/abarenergy" \
  SITE_ENABLED_LINK="$root/etc/nginx/sites-enabled/abarenergy" \
  MOCK_SNIPPET_DST="$root/etc/nginx/snippets/abarenergy-security-headers.conf" \
  MOCK_STATE_DIR="$root/state" \
  bash "$INSTALL_SCRIPT" "$@"
}

echo "[Scenario 1] install-nginx-config.sh --dry-run makes zero changes"
N1="$(setup_mock n1)"
run_install "$N1" --dry-run > "$N1/out.txt" 2>&1
assert_eq "dry-run preserves old snippet" "$(cat "$N1/etc/nginx/snippets/abarenergy-security-headers.conf")" "OLD_SNIPPET"
assert_eq "dry-run preserves old site" "$(cat "$N1/etc/nginx/sites-available/abarenergy")" "OLD_SITE"
assert_eq "dry-run does not call nginx/systemctl" "$([[ -e "$N1/state/calls.log" ]] && echo yes || echo no)" "no"

echo "[Scenario 2] Failed nginx -t rolls back both files and never reloads"
N2="$(setup_mock n2)"
set +e
MOCK_NGINX_FAIL=test run_install "$N2" > "$N2/out.txt" 2>&1
rc=$?
set -e
assert_eq "failed nginx -t exits non-zero" "$([[ $rc -ne 0 ]] && echo ok || echo bad)" "ok"
assert_eq "snippet restored after failed nginx -t" "$(cat "$N2/etc/nginx/snippets/abarenergy-security-headers.conf")" "OLD_SNIPPET"
assert_eq "site restored after failed nginx -t" "$(cat "$N2/etc/nginx/sites-available/abarenergy")" "OLD_SITE"
assert_eq "reload NOT called after failed nginx -t" "$(grep -c 'systemctl reload' "$N2/state/calls.log" || true)" "0"

echo "[Scenario 3] Failed systemctl reload rolls back both files"
N3="$(setup_mock n3)"
set +e
MOCK_NGINX_FAIL=reload run_install "$N3" > "$N3/out.txt" 2>&1
rc=$?
set -e
assert_eq "failed reload exits non-zero" "$([[ $rc -ne 0 ]] && echo ok || echo bad)" "ok"
assert_eq "snippet restored after failed reload" "$(cat "$N3/etc/nginx/snippets/abarenergy-security-headers.conf")" "OLD_SNIPPET"
assert_eq "site restored after failed reload" "$(cat "$N3/etc/nginx/sites-available/abarenergy")" "OLD_SITE"

echo "[Scenario 4] Successful install puts snippet first, passes nginx -t, reloads once"
N4="$(setup_mock n4)"
run_install "$N4" > "$N4/out.txt" 2>&1
assert_eq "snippet updated" "$(grep -c 'X-Frame-Options' "$N4/etc/nginx/snippets/abarenergy-security-headers.conf")" "1"
assert_eq "site updated" "$(grep -c 'abarenergy-security-headers.conf' "$N4/etc/nginx/sites-available/abarenergy" | awk '{print ($1>=1?"yes":"no")}')" "yes"
assert_eq "nginx -t called once" "$(grep -c 'nginx -t' "$N4/state/calls.log" || true)" "1"
assert_eq "systemctl reload called once" "$(grep -c 'systemctl reload nginx' "$N4/state/calls.log" || true)" "1"

echo "[Scenario 5] Newly created sites-enabled symlink is cleaned up on failed nginx -t"
N5="$(setup_mock n5)"
rm -f "$N5/etc/nginx/sites-enabled/abarenergy"
set +e
MOCK_NGINX_FAIL=test run_install "$N5" > "$N5/out.txt" 2>&1
rc=$?
set -e
assert_eq "failed nginx -t with new link exits non-zero" "$([[ $rc -ne 0 ]] && echo ok || echo bad)" "ok"
assert_eq "newly created sites-enabled symlink removed on rollback" "$([[ -e "$N5/etc/nginx/sites-enabled/abarenergy" || -L "$N5/etc/nginx/sites-enabled/abarenergy" ]] && echo yes || echo no)" "no"

echo "[Scenario 6] WRN-14: Misconfigured sites-enabled (wrong symlink or regular file) rejected"
N6A="$(setup_mock n6a)"
rm -f "$N6A/etc/nginx/sites-enabled/abarenergy"
ln -s "/etc/nginx/sites-available/wrong" "$N6A/etc/nginx/sites-enabled/abarenergy"
set +e
run_install "$N6A" > "$N6A/out.txt" 2>&1
rc_6a=$?
set -e
assert_eq "wrong sites-enabled symlink rejected" "$([[ $rc_6a -ne 0 ]] && echo ok || echo bad)" "ok"
assert_eq "snippet untouched on wrong symlink" "$(cat "$N6A/etc/nginx/snippets/abarenergy-security-headers.conf")" "OLD_SNIPPET"

N6B="$(setup_mock n6b)"
rm -f "$N6B/etc/nginx/sites-enabled/abarenergy"
echo "regular-file" > "$N6B/etc/nginx/sites-enabled/abarenergy"
set +e
run_install "$N6B" > "$N6B/out.txt" 2>&1
rc_6b=$?
set -e
assert_eq "regular file at sites-enabled rejected" "$([[ $rc_6b -ne 0 ]] && echo ok || echo bad)" "ok"
assert_eq "site untouched on regular file" "$(cat "$N6B/etc/nginx/sites-available/abarenergy")" "OLD_SITE"

echo "=== Nginx Test Summary: PASS=$PASS FAIL=$FAIL ==="
[[ "$FAIL" -eq 0 ]]
