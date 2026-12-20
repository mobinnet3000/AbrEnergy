#!/usr/bin/env bash
# ==============================================================================
# AbarEnergy Production Smoke-Test Script (Read-Only)
# Checks both local origin (127.0.0.1:3000 / 127.0.0.1:8000) and public HTTPS.
# Never submits POST calculator/auth/contact mutations.
# ==============================================================================
set -euo pipefail

DOMAIN="${ABAR_DOMAIN:-abarenergy.com}"
BASE_URL="${ABAR_BASE_URL:-https://${DOMAIN}}"
ORIGIN_FE="${ORIGIN_FE:-http://127.0.0.1:3000}"
ORIGIN_BE="${ORIGIN_BE:-http://127.0.0.1:8000}"
BACKEND_HEALTH_PROTO="${BACKEND_HEALTH_PROTO:-https}"
PASS=0
FAIL=0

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

check_health_json() {
  local label="$1"
  local url="$2"
  local extra_header="${3:-}"
  local raw code body
  local curl_args=(-sS --connect-timeout 3 --max-time 15 -w $'\n%{http_code}')
  if [[ -n "$extra_header" ]]; then
    curl_args+=(-H "$extra_header")
  fi
  if ! raw="$(curl "${curl_args[@]}" "$url" 2>/dev/null)"; then
    echo "[FAIL] $label ($url -> request failed or timed out)"
    FAIL=$((FAIL+1))
    return 0
  fi
  code="${raw##*$'\n'}"
  body="${raw%$'\n'*}"
  if [[ "$code" != "200" ]]; then
    echo "[FAIL] $label ($url -> HTTP ${code:-000}, expected 200)"
    FAIL=$((FAIL+1))
    return 0
  fi
  if is_json_status_ok "$body"; then
    echo "[PASS] $label ($url -> HTTP 200, JSON status=ok)"
    PASS=$((PASS+1))
  else
    echo "[FAIL] $label ($url -> HTTP 200, invalid or non-ok JSON body)"
    FAIL=$((FAIL+1))
  fi
}

check_status() {
  local label="$1"
  local url="$2"
  local expected="$3"
  local code
  code=$(curl -sS -o /dev/null -w "%{http_code}" --max-time 15 "$url" || echo "000")
  if [[ "$code" == "$expected" ]]; then
    echo "[PASS] $label ($url -> HTTP $code)"
    PASS=$((PASS+1))
  else
    echo "[FAIL] $label ($url -> HTTP $code, expected $expected)"
    FAIL=$((FAIL+1))
  fi
}

check_body_contains() {
  local label="$1"
  local url="$2"
  local pattern="$3"
  if curl -fsSL --max-time 15 "$url" | grep -qE "$pattern"; then
    echo "[PASS] $label ($url contains '$pattern')"
    PASS=$((PASS+1))
  else
    echo "[FAIL] $label ($url missing '$pattern')"
    FAIL=$((FAIL+1))
  fi
}

echo "=== AbarEnergy Origin & Public Smoke Test (${BASE_URL}) ==="

# 1. Origin checks
check_health_json "Origin BE health" "${ORIGIN_BE}/api/v1/health/" "X-Forwarded-Proto: ${BACKEND_HEALTH_PROTO}"
check_status "Origin FE /fa" "${ORIGIN_FE}/fa" "200"
check_status "Origin FE /en" "${ORIGIN_FE}/en" "200"
check_status "Origin FE /ar" "${ORIGIN_FE}/ar" "200"

# 2. Public redirects
if [[ "${SKIP_EXTERNAL_REDIRECTS:-false}" != "true" ]]; then
  check_status "HTTP -> HTTPS redirect" "http://${DOMAIN}/" "301"
  check_status "WWW -> apex HTTPS redirect" "https://www.${DOMAIN}/" "301"
fi

# 3. Backend API endpoints (read-only GET)
check_health_json "Public API health" "${BASE_URL}/api/v1/health/"
check_status "Public API site-config" "${BASE_URL}/api/v1/site-config/" "200"
check_status "Public API zones" "${BASE_URL}/api/v1/calculator/catalog/zones/" "200"
check_status "Public API provinces" "${BASE_URL}/api/v1/calculator/catalog/provinces/" "200"
check_status "Public API panels" "${BASE_URL}/api/v1/calculator/catalog/panels/" "200"

# 4. Frontend locales, content & SEO routes
for loc in fa en ar; do
  check_status "Frontend /${loc}" "${BASE_URL}/${loc}" "200"
  check_status "Frontend /${loc}/calculator" "${BASE_URL}/${loc}/calculator" "200"
  check_status "Frontend /${loc}/products" "${BASE_URL}/${loc}/products" "200"
done

check_body_contains "FA HTML renders RTL" "${BASE_URL}/fa" "<html[^>]*dir=\"rtl\""
check_status "Sitemap XML" "${BASE_URL}/sitemap.xml" "200"
check_status "Robots TXT" "${BASE_URL}/robots.txt" "200"

# 4b. Django Admin & Static/Media isolation
check_status "Django Admin (/admin/login/)" "${BASE_URL}/admin/login/" "200"
check_status "Django Static (/static/admin/css/base.css)" "${BASE_URL}/static/admin/css/base.css" "200"

static_cc=$(curl -sSI --max-time 10 "${BASE_URL}/static/admin/css/base.css" | grep -i '^cache-control:' || true)
if echo "$static_cc" | grep -qi "public" && echo "$static_cc" | grep -qi "immutable"; then
  echo "[PASS] Static Cache-Control is public, immutable ($static_cc)"
  PASS=$((PASS+1))
else
  echo "[FAIL] Static /static/admin/css/base.css missing 'public, immutable' (got: '${static_cc}')"
  FAIL=$((FAIL+1))
fi

if [[ -n "${SMOKE_MEDIA_PATH:-}" ]]; then
  media_hdrs=$(curl -sS -D - -o /dev/null --max-time 10 "${BASE_URL}${SMOKE_MEDIA_PATH}" || true)
  media_status=$(echo "$media_hdrs" | awk 'toupper($1) ~ /^HTTP\// {c=$2} END{print c}')
  media_ct=$(echo "$media_hdrs" | grep -i '^content-type:' | tail -n1 | sed -E 's/^[Cc]ontent-[Tt]ype:[[:space:]]*//; s/\r$//')
  if [[ "$media_status" == "200" ]] && [[ -n "$media_ct" ]] && ! echo "$media_ct" | grep -qi "text/html"; then
    echo "[PASS] Django Media (${SMOKE_MEDIA_PATH} -> HTTP 200, Content-Type: ${media_ct})"
    PASS=$((PASS+1))
  else
    echo "[FAIL] Django Media (${SMOKE_MEDIA_PATH} -> HTTP ${media_status:-000}, Content-Type: '${media_ct:-none}', expected 200 non-HTML)"
    FAIL=$((FAIL+1))
  fi
fi

# Always verify missing media returns 404 directly from Nginx AND is not cached
missing_media_hdrs=$(curl -sS -D - -o /dev/null --max-time 10 "${BASE_URL}/media/__smoke_probe__.png" || true)
missing_media_code=$(echo "$missing_media_hdrs" | awk 'toupper($1) ~ /^HTTP\// {c=$2} END{print c}')
if [[ "$missing_media_code" == "404" ]]; then
  echo "[PASS] Missing media returns 404 directly from Nginx (${BASE_URL}/media/__smoke_probe__.png -> HTTP 404)"
  PASS=$((PASS+1))
else
  echo "[FAIL] Unexpected missing /media/ response (HTTP ${missing_media_code:-000}, expected 404)"
  FAIL=$((FAIL+1))
fi
missing_media_cc=$(echo "$missing_media_hdrs" | tr -d '\r' | grep -i '^cache-control:' || true)
if echo "$missing_media_cc" | grep -qiE 'immutable|max-age=604800|max-age=2592000'; then
  echo "[FAIL] Missing media 404 must NOT be long-term cached (got: '${missing_media_cc}')"
  FAIL=$((FAIL+1))
else
  echo "[PASS] Missing media 404 not long-term cached"
  PASS=$((PASS+1))
fi

# 4c. Redirect Query String preservation & No 127.0.0.1:3000 leak
check_redirect_safe() {
  local label="$1"
  local url="$2"
  local expected_query="$3"
  local headers location code
  headers=$(curl -sS -D - -o /dev/null --max-time 10 "$url" || true)
  code=$(echo "$headers" | awk 'toupper($1) ~ /^HTTP\// {c=$2} END{print c}')
  location=$(echo "$headers" | grep -i '^location:' | tail -n1 | sed -E 's/^[Ll]ocation:[[:space:]]*//; s/\r$//')
  if [[ "$code" =~ ^30[1278]$ ]] && ! echo "$location" | grep -qE '127\.0\.0\.1:3000|localhost:3000'; then
    if [[ -z "$expected_query" ]] || echo "$location" | grep -qF "$expected_query"; then
      echo "[PASS] $label ($url -> HTTP $code, Location: $location)"
      PASS=$((PASS+1))
      return 0
    fi
  fi
  echo "[FAIL] $label ($url -> HTTP ${code:-000}, Location: '${location:-none}', expected redirect preserving '${expected_query}' without 127.0.0.1:3000)"
  FAIL=$((FAIL+1))
}

check_redirect_safe "Root redirect preserves query & canonical host" "${BASE_URL}/?utm_source=smoke" "utm_source=smoke"
check_redirect_safe "Calculator redirect preserves query & canonical host" "${BASE_URL}/calculator?edit=42" "edit=42"

# 4d. Security Headers verification (presence, no duplicates, /admin/ Referrer-Policy=same-origin)
check_single_header() {
  local label="$1"
  local raw_headers="$2"
  local hdr_name="$3"
  local expected_substr="${4:-}"
  local matches count val
  matches=$(printf '%s\n' "$raw_headers" | tr -d '\r' | grep -i "^${hdr_name}:" || true)
  count=$(printf '%s' "$matches" | grep -c . || true)
  if [[ "$count" -ne 1 ]]; then
    echo "[FAIL] $label: expected 1 '${hdr_name}' header, got ${count}"
    FAIL=$((FAIL+1))
    return 0
  fi
  val=$(printf '%s' "$matches" | sed -E "s/^[^:]+:[[:space:]]*//")
  if [[ -n "$expected_substr" ]] && ! echo "$val" | grep -qiF "$expected_substr"; then
    echo "[FAIL] $label: '${hdr_name}' value '${val}' missing expected '${expected_substr}'"
    FAIL=$((FAIL+1))
    return 0
  fi
  echo "[PASS] $label: single '${hdr_name}: ${val}'"
  PASS=$((PASS+1))
}

check_hsts_header() {
  local label="$1"
  local raw_headers="$2"
  local min_max_age="${3:-31536000}"
  local matches count val max_age
  matches=$(printf '%s\n' "$raw_headers" | tr -d '\r' | grep -i '^strict-transport-security:' || true)
  count=$(printf '%s' "$matches" | grep -c . || true)
  if [[ "$count" -ne 1 ]]; then
    echo "[FAIL] $label: expected 1 'strict-transport-security' header, got ${count}"
    FAIL=$((FAIL+1))
    return 0
  fi
  val=$(printf '%s' "$matches" | sed -E 's/^[^:]+:[[:space:]]*//')
  max_age=$(printf '%s' "$val" | sed -nE 's/.*max-age=([0-9]+).*/\1/ip')
  if [[ -z "$max_age" || "$max_age" -lt "$min_max_age" ]]; then
    echo "[FAIL] $label: HSTS max-age='${max_age:-missing}' is below required ${min_max_age} ('${val}')"
    FAIL=$((FAIL+1))
    return 0
  fi
  echo "[PASS] $label: single HSTS header with max-age=${max_age} (>= ${min_max_age})"
  PASS=$((PASS+1))
}

sec_headers=$(curl -sS -D - -o /dev/null --max-time 10 "${BASE_URL}/fa" || true)
check_single_header "Frontend /fa" "$sec_headers" "x-frame-options" "DENY"
check_single_header "Frontend /fa" "$sec_headers" "x-content-type-options" "nosniff"
check_single_header "Frontend /fa" "$sec_headers" "referrer-policy" "strict-origin-when-cross-origin"
check_hsts_header "Frontend /fa" "$sec_headers" 31536000

admin_headers=$(curl -sS -D - -o /dev/null --max-time 10 "${BASE_URL}/admin/login/" || true)
check_single_header "Django /admin/login/" "$admin_headers" "x-frame-options" "DENY"
check_single_header "Django /admin/login/" "$admin_headers" "x-content-type-options" "nosniff"
check_single_header "Django /admin/login/" "$admin_headers" "referrer-policy" "same-origin"
check_hsts_header "Django /admin/login/" "$admin_headers" 31536000

api_headers=$(curl -sS -D - -o /dev/null --max-time 10 "${BASE_URL}/api/v1/site-config/" || true)
check_single_header "API /api/v1/site-config/" "$api_headers" "x-frame-options" "DENY"
check_single_header "API /api/v1/site-config/" "$api_headers" "x-content-type-options" "nosniff"
check_single_header "API /api/v1/site-config/" "$api_headers" "referrer-policy" "strict-origin-when-cross-origin"
check_hsts_header "API /api/v1/site-config/" "$api_headers" 31536000

check_single_header "Missing media 404" "$missing_media_hdrs" "x-content-type-options" "nosniff"
check_single_header "Missing media 404" "$missing_media_hdrs" "x-frame-options" "DENY"
check_hsts_header "Missing media 404" "$missing_media_hdrs" 31536000

if [[ -z "$sec_headers" ]]; then
  echo "[FAIL] Server header check failed: empty response from ${BASE_URL}/fa"
  FAIL=$((FAIL+1))
else
  server_hdr=$(printf '%s\n' "$sec_headers" | tr -d '\r' | grep -i '^server:' || true)
  if echo "$server_hdr" | grep -qE 'nginx/[0-9]'; then
    echo "[FAIL] Server header exposes Nginx version: '${server_hdr}'"
    FAIL=$((FAIL+1))
  else
    echo "[PASS] Server version hidden (server_tokens off)"
    PASS=$((PASS+1))
  fi
fi

# 5. Cache-Control verification on dynamic API & sensitive/public HTML routes
if curl -sSI --max-time 10 "${BASE_URL}/api/v1/calculator/catalog/zones/" | grep -qi "no-store\|no-cache"; then
  echo "[PASS] API Cache-Control prevents stale CDN caching"
  PASS=$((PASS+1))
else
  echo "[FAIL] API response missing no-store/no-cache header"
  FAIL=$((FAIL+1))
fi

for priv_path in "/fa/login" "/fa/admin" "/fa/dashboard" "/admin/login/" "/FA/admin"; do
  priv_cc=$(curl -sSI --max-time 10 "${BASE_URL}${priv_path}" | grep -i '^cache-control:' || true)
  if echo "$priv_cc" | grep -qi "private" && echo "$priv_cc" | grep -qi "no-store"; then
    echo "[PASS] Private Cache-Control on ${priv_path} ($priv_cc)"
    PASS=$((PASS+1))
  else
    echo "[FAIL] Missing 'private, no-store' Cache-Control on ${priv_path} (got: '${priv_cc}')"
    FAIL=$((FAIL+1))
  fi
done

check_redirect_safe "Bare /admin redirects to /admin/" "${BASE_URL}/admin" "/admin/"

pub_cc=$(curl -sSI --max-time 10 "${BASE_URL}/fa" | grep -i '^cache-control:' || true)
if echo "$pub_cc" | grep -qi "public"; then
  echo "[PASS] Public Cache-Control preserved on /fa ($pub_cc)"
  PASS=$((PASS+1))
else
  echo "[WARN] Public /fa missing 'public' Cache-Control (got: '${pub_cc}')"
fi

echo "=== Smoke Test Summary: PASS=$PASS FAIL=$FAIL ==="
[[ "$FAIL" -eq 0 ]]
