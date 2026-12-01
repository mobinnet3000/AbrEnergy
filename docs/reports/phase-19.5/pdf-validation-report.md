# Phase 19.5 — Trilingual PDF Validation Report (Scope C)

## 1. Execution & Artifacts
Generated real PDF outputs via `AbrEnergy/apps/calculator/pdf_service.py` (`generate_calculation_pdf(calc_data, lang=...)`) for all three supported locales and inspected the rendered pages visually:
- [sample-report-fa.pdf](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-19.5/evidence/sample-report-fa.pdf) (`51,390` bytes, `%PDF-1.4`)
- [sample-report-en.pdf](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-19.5/evidence/sample-report-en.pdf) (`38,652` bytes, `%PDF-1.4`)
- [sample-report-ar.pdf](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-19.5/evidence/sample-report-ar.pdf) (`50,250` bytes, `%PDF-1.4`)

## 2. Verification Checklist
| Check | Status | Observed Evidence |
| --- | --- | --- |
| Persian/Arabic letter shaping & joining (Windows) | **Pass** | `get_pdf_font_status()` resolved `C:\Windows\Fonts\tahoma.ttf` (`supports_rtl_unicode: True`); letters in `fa` and `ar` PDFs are properly shaped and connected via `arabic_reshaper` + `python-bidi`. |
| Number formatting & battery/panel capacity | **Pass** | Battery capacity formatted to 2 decimals (`63.80 Ah`, `3.06 kWh \| 48V`); panel count (`1`) and array capacity (`620.0 Watts / 0.62 kW`) match calculation output. |
| Removal of obsolete Phase 16 subtitle | **Pass** | `b"Phase 16" in pdf_bytes` is `False` across `fa`, `en`, and `ar`; clean `AbarEnergy Solar Engineering Report` subtitle used. |
| Portable path lookup (no hardcoded single-machine path) | **Pass** | `_get_font_candidates()` checks `ABAR_PDF_FONT_PATH`, `settings.PDF_FONT_PATH`, bundled `apps/calculator/fonts/` & `static/fonts/`, Linux standard paths, macOS, and `%WINDIR%/Fonts/...`. |
| Multi-line RTL paragraph wrapping | **Minor Defect Observed** | In `sample-report-fa.pdf` and `sample-report-ar.pdf`, `notice_html` is shaped once with `get_display()` before ReportLab wraps long `<br/>` lines, causing wrapped bullet lines to display in reversed visual line order. Also in `sample-report-ar.pdf`, `المجموع` in the narrow `38pt` `#` column wraps across 2 lines, and `ابر` in the `fa` header title wraps onto a second line. |
| Linux container Persian/Arabic typography | **Blocked (Asset Provisioning)** | `AbrEnergy/docker/Dockerfile` installs `fonts-dejavu-core` (`DejaVuSans.ttf`), which guarantees valid Unicode/Latin rendering and basic Arabic presentation forms, but no licensed high-polish Persian/Arabic TrueType font (e.g., SIL OFL Vazirmatn or Noto Sans Arabic) is bundled in the repository. |

## 3. Blocked Decision Required (Linux Font Asset)
Per Phase 19.5 rules, no third-party font binary was downloaded or added to Git without owner approval and license verification:
- **Recommended Options for Owner Approval:**
  1. Bundle **Vazirmatn** (SIL Open Font License 1.1) in `AbrEnergy/apps/calculator/fonts/Vazirmatn-Regular.ttf` (already listed first in `_get_font_candidates()`).
  2. Install `fonts-noto-core` / `fonts-vazirmatn` in `AbrEnergy/docker/Dockerfile` or mount a licensed font via `ABAR_PDF_FONT_PATH` / `settings.PDF_FONT_PATH`.
- Until an approved Persian/Arabic font is provisioned in Linux runtime images, Linux PDF output for `fa`/`ar` relies on `DejaVuSans` (rudimentary Arabic glyph shaping) rather than production-grade Persian/Arabic typography.
