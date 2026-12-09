# Phase 19.8 — PDF Font Rendering Architecture Audit

## 1. Scope & Inspected Files
- `AbrEnergy/apps/calculator/pdf_service.py` (899 lines)
- `AbrEnergy/apps/calculator/card_image.py` (206 lines)
- `AbrEnergy/apps/calculator/tests/test_phase19_6_pdf_rtl.py` (145 lines)
- Phase 19.6 PDF evidence:
  - `docs/reports/phase-19.6/evidence/sample-report-fa.pdf` (`51,122` bytes)
  - `docs/reports/phase-19.6/evidence/sample-report-en.pdf` (`37,376` bytes)
  - `docs/reports/phase-19.6/evidence/sample-report-ar.pdf` (`50,060` bytes)

## 2. Font Selection by Environment

### 2.1 Windows (Observed in Local Audit)
In `pdf_service.py`:
- `_get_font_candidates()` checks:
  1. `ABAR_PDF_FONT_PATH` env var (`CustomPDFFont`)
  2. `settings.PDF_FONT_PATH` (`ConfiguredPDFFont`)
  3. Bundled directories (`apps/calculator/fonts/` and `AbrEnergy/static/fonts/`) for `Vazirmatn-Regular.ttf`, `DejaVuSans.ttf`, `NotoSansArabic-Regular.ttf`, `FreeSans.ttf`
  4. Linux standard paths (`/usr/share/fonts/truetype/vazirmatn/...`, `noto/...`, `dejavu/...`, `freefont/...`)
  5. macOS paths
  6. Windows paths (`%WINDIR%\Fonts\tahoma.ttf`, `arial.ttf`)
- Running `get_pdf_font_status()` on this Windows host returned:
  - `font_name`: `Tahoma`
  - `font_path`: `C:\Windows\Fonts\tahoma.ttf`
  - `supports_rtl_unicode`: `True`
- In `card_image.py`, `_find_font(size, bold)` checks `ABAR_PDF_FONT_PATH`, bundled `Vazirmatn-Regular/Bold.ttf`, Linux DejaVu/Noto/FreeSans, and Windows `tahoma.ttf`/`tahomabd.ttf`.

### 2.2 Linux (Docker Production & Dev)
- **`AbrEnergy/docker/Dockerfile` (Production)**: Installs `fonts-dejavu-core`. No `Vazirmatn`, `NotoSansArabic`, or `FreeSans` is installed or bundled. Therefore, `_init_fonts()` resolves `/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf` (`PERSIAN_FONT_NAME = "DejaVuSans"`, `SUPPORTS_RTL_UNICODE = True`).
- **`AbrEnergy/docker/Dockerfile.dev` (Development)**: Installs **no** font packages at all (`fonts-dejavu-core` is omitted). Unless a font is mounted or bundled, `_init_fonts()` finds no TTF file, logs a warning, and falls back to ReportLab's built-in `Helvetica` (`SUPPORTS_RTL_UNICODE = False`), which cannot render Persian/Arabic glyphs.

## 3. Font Embedding in Generated PDFs
Inspected the Phase 19.6 PDF artifacts directly:
- `sample-report-fa.pdf`: `BaseFonts: {b'Helvetica', b'AAAAAA+Tahoma'}`, `FontFile2_count: 1`
- `sample-report-en.pdf`: `BaseFonts: {b'Helvetica', b'AAAAAA+Tahoma'}`, `FontFile2_count: 1`
- `sample-report-ar.pdf`: `BaseFonts: {b'Helvetica', b'AAAAAA+Tahoma'}`, `FontFile2_count: 1`
- **Conclusion**: ReportLab (`5.1.0`) embeds the registered `TTFont` as a subsetted TrueType font (`AAAAAA+Tahoma`, `/FontFile2`). `Helvetica` also appears in the PDF font resource dictionary because `getSampleStyleSheet()` initializes default styles, even though all `ParagraphStyle` instances in `generate_calculation_pdf()` set `fontName=PERSIAN_FONT_NAME`.

## 4. Determinism of Font Discovery
- Font discovery is **environment-dependent**, not deterministic across OSes:
  - Windows selects `Tahoma`.
  - Linux production selects `DejaVuSans`.
  - Linux dev (current `Dockerfile.dev`) falls back to `Helvetica` (Latin only).
- Because `Tahoma`, `DejaVuSans`, and `Vazirmatn` have different glyph metrics (`stringWidth`), line wrapping (`_wrap_tokens`) and table cell fit (e.g., `المجموع` in `col_idx`) can differ between Windows dev and Linux production unless a single bundled/pinned font is used across all environments.

## 5. Regular vs. Bold Font Support
- **`pdf_service.py` Limitation**: `_init_fonts()` only calls `pdfmetrics.registerFont(TTFont(name, path))` for a **single** Regular TTF file and never calls `pdfmetrics.registerFontFamily(name, normal=name, bold=bold_name, ...)`.
- **Observed Behavior**: Testing `Paragraph('<b>Bold</b> Regular', style)` in ReportLab `5.1.0` with `fontName='Tahoma'` (without `registerFontFamily`) confirmed that both `Bold` and `Regular` resolve to `fontName: Tahoma` (Regular weight). Thus, all `<b>...</b>` tags in `pdf_service.py` (KPI values, notice headings, total rows, bold formulas) currently render in **Regular** weight, not true Bold.
- **`card_image.py` Behavior**: `_find_font(size, bold=True)` already searches for separate `-Bold.ttf` / `tahomabd.ttf` files, except when `ABAR_PDF_FONT_PATH` is set (which overrides both regular and bold with a single path).

## 6. Missing Font Diagnostics vs. Silent Fallback
- If `ABAR_PDF_FONT_PATH` or `settings.PDF_FONT_PATH` points to a non-existent path, `_init_fonts()` checks `os.path.exists(path)` and **silently skips** it without logging a warning.
- Only if `os.path.exists(path)` is `True` and `TTFont(...)` raises an exception is `logger.warning(...)` emitted.
- Only if **every** candidate fails does `_init_fonts()` log `"No Unicode RTL TTF font found..."` and fall back to `Helvetica`.

## 7. Configurability & RTL Pipeline Compatibility
- `pdf_service.py` already centralizes font resolution in `_get_font_candidates()` and `_init_fonts()`, and passes `font_name=PERSIAN_FONT_NAME` into `_format_text()` and `ParagraphStyle`.
- **Gap**: Supporting a configurable font family with true Regular + Bold weights requires extending `_init_fonts()` to resolve a `(regular_path, bold_path)` pair and call `pdfmetrics.registerFontFamily()`, without duplicating rendering or RTL logic.
- **RTL Pipeline (`arabic_reshaper` 3.1.0 + `python-bidi`)**: Phase 19.6 fixed multiline RTL wrapping via `_shape_rtl_html()` (splitting `<br/>`, parsing `<b>...</b>`, reshaping with `arabic_reshaper`, wrapping via `pdfmetrics.stringWidth()`, and applying `get_display(..., base_dir=base_dir)` per visual line). Any candidate font must work cleanly with Unicode Arabic Presentation Forms-A/B produced by `arabic_reshaper` and Basic Latin characters.
