# Phase 23.5 — PDF Production Verification

**Date:** 2026-12-08  
**Environment:** Windows 11 (`Python 3.14.6`, `ReportLab`, `arabic-reshaper`, `python-bidi`, `jdatetime`). Linux container PDF rendering: **`NOT VERIFIED`** (Docker/Linux unavailable).

---

## 1. Automated & Sample PDF Verification (Windows Host)

| Check | Evidence | Status |
|---|---|---|
| Font Discovery & License | `pdf_service.get_pdf_font_status()` -> `font_name='Vazirmatn'`, `bold_font_name='Vazirmatn-Bold'`, `has_real_bold=True`, `supports_rtl_unicode=True`, `diagnostics=[]`; `Vazirmatn-Regular.ttf`, `Vazirmatn-Bold.ttf`, `OFL.txt` present in `AbrEnergy/apps/calculator/fonts/` | **PASS (Windows)** |
| PDF Unit & RTL/Font Tests | `pytest -q`: `test_phase19_6_pdf_rtl.py` (14 passed) and `test_phase19_9_pdf_fonts.py` (16 passed) | **PASS (Windows)** |
| Live Browser PDF Download | `phase-19-4-calculator-e2e.spec.ts`: `POST /api/v1/calculator/pdf/` returned HTTP `200` with `Content-Type: application/pdf` | **PASS (Windows)** |
| Sample PDF Generation (`fa`, `ar`, `en`) | Generated via `pdf_service.generate_calculation_pdf(res, lang=...)`: `sample_fa.pdf` (`36,710` bytes, `%PDF-1.4`, `Vazirmatn` embedded), `sample_ar.pdf` (`36,260` bytes, `%PDF-1.4`, `Vazirmatn` embedded), `sample_en.pdf` (`25,167` bytes, `%PDF-1.4`, `Vazirmatn` embedded) | **PASS (Windows)** |
| **Linux Container PDF Rendering & Visual Inspection** | Not executed (Docker/Linux unavailable on host) | **NOT VERIFIED (Release Blocker)** |

---

## 2. Required Linux Verification Before Production Release

Before Production go-live, an operator must generate sample `fa`, `ar`, and `en` PDFs inside the built Linux `django` container and visually inspect rendered pages (using `pdftoppm` / PDF viewer) for:
1. Persian (`fa`) and Arabic (`ar`) glyph shaping and bidi ordering
2. RTL table column alignment and borders
3. Numbers, units (`kW`, `kWh`, `Ah`, `W`), and Jalali/Gregorian dates
4. `Vazirmatn-Regular` and `Vazirmatn-Bold` embedding
5. Page breaks, headers, and footers on multi-appliance reports
