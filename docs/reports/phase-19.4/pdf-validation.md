# Scope F — PDF Reliability & Localization Validation Report

## Changes Implemented
1. **Removed Obsolete Phase Subtitle**: Replaced `"AbarEnergy Phase 16"` in `AbrEnergy/apps/calculator/pdf_service.py` with clean localization-appropriate brand subtitles in `_PDF_STRINGS`.
2. **Portable Cross-Platform Font Loading (`_get_font_candidates` & `get_pdf_font_status`)**:
   - Eliminated hardcoded reliance on Windows-only `C:\Windows\Fonts\tahoma.ttf`.
   - Candidate resolution order:
     1. `ABAR_PDF_FONT_PATH` environment variable
     2. `settings.PDF_FONT_PATH`
     3. Bundled project static/app font paths (`apps/calculator/fonts/`, `static/fonts/`, etc.)
     4. Linux standard system fonts (`DejaVuSans.ttf`, `FreeSans.ttf`, Noto Sans Arabic/Farsi if present)
     5. macOS `/Library/Fonts/...`
     6. Windows `%WINDIR%/Fonts/tahoma.ttf` and `arial.ttf`
   - Added `fonts-dejavu-core` to `AbrEnergy/docker/Dockerfile` so Linux container deployments always have a valid Unicode TrueType font installed.
   - Synchronized portable font search in `AbrEnergy/apps/calculator/card_image.py` (`_find_font`).
3. **Multilingual PDF Output (`fa` / `en` / `ar`)**:
   - Added `_PDF_STRINGS` and RTL shaping helper `_format_text()` supporting Persian (`fa`), English (`en`), and Arabic (`ar`).
   - Updated `export_calculation_pdf` (`AbrEnergy/apps/calculator/api/v1/views/calculator.py`) to accept `lang` (`fa`/`en`/`ar`, defaulting cleanly) and pass `lang=lang` into `generate_calculation_pdf(...)`.
   - Frontend `calculator/page.tsx` and `dashboard/calculations/page.tsx` pass `lang: locale` when downloading PDF reports.
4. **Numeric Precision Consistency**:
   - Unified battery capacity formatting (`bat_ah`) to 2 decimal places (`f"{float(...):.2f}"`), matching the calculation API response.

## Font Licensing & Arabic/Persian Glyph Coverage Disclosure
- Per project policy, no unlicensed third-party proprietary font files were introduced into git.
- On Windows development environments, `C:\Windows\Fonts\tahoma.ttf` provides verified Arabic/Persian glyph shaping (`get_pdf_font_status()` returns `supports_rtl_unicode: True`).
- In Linux containers with `fonts-dejavu-core`, English PDF output and Latin technical formulas/numbers render reliably; for Persian/Arabic RTL typography in headless Linux production, operators can mount an approved open-license font (e.g., SIL OFL Vazirmatn or DejaVu/Noto Arabic) via `ABAR_PDF_FONT_PATH`.

## Verification
- **Backend pytest (`TestPdfReliabilityAndLocalization194`)**: Verified `get_pdf_font_status()`, valid `%PDF` output bytes across `lang='fa'`, `'en'`, and `'ar'`, and end-to-end `/api/v1/calculator/pdf/` `200 OK` PDF generation.
- **Playwright E2E (`phase-19-4-calculator-e2e.spec.ts` Tests 01 & 02)**: Verified live browser PDF downloads on `/fa/calculator` (`lang: 'fa'`) and `/en/calculator` (`lang: 'en'`).
