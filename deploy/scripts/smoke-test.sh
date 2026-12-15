#!/usr/bin/env bash
# ==============================================================================
# AbarEnergy Production Smoke-Test Script
# Run after DNS propagation, SSL issuance, and systemd startup.
# Usage: bash /opt/abarenergy/deploy/scripts/smoke-test.sh
# ==============================================================================
set -euo pipefail

DOMAIN="abarenergy.com"
BASE_URL="https://${DOMAIN}"
PASS=0
FAIL=0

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

echo "=== AbarEnergy Production Smoke Test (${BASE_URL}) ==="

# 1. Redirects
check_status "HTTP -> HTTPS redirect" "http://${DOMAIN}/" "301"
check_status "WWW -> apex HTTPS redirect" "https://www.${DOMAIN}/" "301"

# 2. Backend API endpoints
check_status "API health" "${BASE_URL}/api/v1/health/" "200"
check_status "API site-config" "${BASE_URL}/api/v1/site-config/" "200"
check_status "API calculator zones" "${BASE_URL}/api/v1/calculator/catalog/zones/" "200"
check_status "API calculator panels" "${BASE_URL}/api/v1/calculator/catalog/panels/" "200"

# 3. Frontend locales & SEO routes
check_status "Frontend /fa" "${BASE_URL}/fa" "200"
check_status "Frontend /en" "${BASE_URL}/en" "200"
check_status "Frontend /ar" "${BASE_URL}/ar" "200"
check_status "Sitemap XML" "${BASE_URL}/sitemap.xml" "200"
check_status "Robots TXT" "${BASE_URL}/robots.txt" "200"

# 4. Verify canonical site_url in site-config
SITE_CFG=$(curl -sS --max-time 10 "${BASE_URL}/api/v1/site-config/" || true)
if echo "$SITE_CFG" | grep -q "https://abarenergy.com"; then
  echo "[PASS] site-config returns https://abarenergy.com"
  PASS=$((PASS+1))
else
  echo "[WARN] site-config does not yet return https://abarenergy.com — update SiteSettings in Admin Panel!"
fi

echo "=== Smoke Test Summary: PASS=$PASS FAIL=$FAIL ==="
[[ "$FAIL" -eq 0 ]]
