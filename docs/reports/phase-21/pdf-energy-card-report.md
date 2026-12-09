# Phase 21 — PDF & Energy Card PNG Verification Report

## 1. Font Discovery & Embedding
- `get_pdf_font_status()` & `get_card_font_status()` confirmed:
  - Regular: `AbrEnergy/apps/calculator/fonts/Vazirmatn-Regular.ttf`
  - Bold: `AbrEnergy/apps/calculator/fonts/Vazirmatn-Bold.ttf`
  - `has_real_bold: true`, `supports_rtl_unicode: true`, `diagnostics: []`.

## 2. Generated PDF Verification (`generate_calculation_pdf`)

| Locale | File | Size (bytes) | Valid `%PDF-` Header | `Vazirmatn` Embedded | Status |
|---|---|---|---|---|---|
| `fa` | [sample-calc-fa.pdf](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-21/evidence/sample-calc-fa.pdf) | `36,127` | Yes | Yes | **PASS** |
| `en` | [sample-calc-en.pdf](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-21/evidence/sample-calc-en.pdf) | `23,587` | Yes | Yes | **PASS** |
| `ar` | [sample-calc-ar.pdf](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-21/evidence/sample-calc-ar.pdf) | `35,730` | Yes | Yes | **PASS** |

- Live browser PDF download (`POST /api/v1/calculator/pdf/`) also verified in Playwright with HTTP `200` and `content-type: application/pdf`.

## 3. Generated Energy Card PNG Verification (`render_energy_card_png`)

| Locale | File | Dimensions | Size (bytes) | Mode / Format | Visual Inspection | Status |
|---|---|---|---|---|---|---|
| `fa` | [sample-energy-card-fa.png](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-21/evidence/sample-energy-card-fa.png) | `1200x675` | `57,621` | `RGB` / `PNG` | Clean RTL, Jalali date, proper shaping, no PII | **PASS** |
| `en` | [sample-energy-card-en.png](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-21/evidence/sample-energy-card-en.png) | `1200x675` | `47,773` | `RGB` / `PNG` | Clean LTR; mixed Persian fallback text shaped properly after Phase 21 fix | **PASS** |
| `ar` | [sample-energy-card-ar.png](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-21/evidence/sample-energy-card-ar.png) | `1200x675` | `51,830` | `RGB` / `PNG` | Clean RTL, Gregorian date, proper shaping, no PII | **PASS** |

## 4. Defect Found & Fixed in Phase 21
- **Defect:** In `AbrEnergy/apps/calculator/card_image.py`, `txt()` skipped `arabic_reshaper` + `python-bidi` when `lang == "en"` (`is_rtl = False`), causing Persian `display_name` or fallback Persian `city`/`province` names on English Energy Cards to render disconnected and reversed.
- **Fix:** Updated `_rtl()` and `txt()` in `card_image.py` to detect Arabic/Persian Unicode (`[\u0600-\u06FF]`) and apply reshaping + `get_display(..., base_dir="L" | "R")` for mixed-script text in LTR mode as well.
- **Regression Test:** Added `test_english_energy_card_shapes_persian_fallback_text` in `test_phase18_energy_card_gamification.py` (all 13 tests in file PASS).

## 5. Verdict
**PASS**
