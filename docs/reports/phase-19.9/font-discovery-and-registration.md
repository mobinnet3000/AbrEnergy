# Phase 19.9 — Unified Font Discovery & ReportLab Bold Registration

## 1. Unified Font Discovery (`pdf_service.py` & `card_image.py`)
Both `AbrEnergy/apps/calculator/pdf_service.py` and `AbrEnergy/apps/calculator/card_image.py` now share `get_font_family_candidates()` returning `(family_name, regular_path, bold_path)` tuples in deterministic priority order:
1. Explicit overrides (`ABAR_PDF_FONT_PATH` / `ABAR_PDF_FONT_BOLD_PATH` env vars or `settings.PDF_FONT_PATH` / `settings.PDF_FONT_BOLD_PATH`) — missing override paths emit a `logger.warning` and record an entry in `FONT_DIAGNOSTICS`.
2. Project-bundled `AbrEnergy/apps/calculator/fonts/` (`Vazirmatn-Regular.ttf` + `Vazirmatn-Bold.ttf` first, then `DejaVuSans`, `NotoSansArabic`, `FreeSans`).
3. Project `static/fonts/` fallback.
4. Linux standard system font paths (including `/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf` and `DejaVuSans-Bold.ttf`).
5. macOS standard font paths.
6. Windows OS fonts (`%WINDIR%\Fonts\tahoma.ttf` / `tahomabd.ttf`, `arial.ttf` / `arialbd.ttf`) as last-resort fallback only — never overriding bundled Vazirmatn.

## 2. ReportLab Regular + Bold Family Registration
In `AbrEnergy/apps/calculator/pdf_service.py`:
- `_register_ttfont_safe(font_name, font_path, force=False)` prevents duplicate-registration errors when `_init_fonts()` is called multiple times.
- `_init_fonts()` registers both `"Vazirmatn"` (`Vazirmatn-Regular.ttf`) and `"Vazirmatn-Bold"` (`Vazirmatn-Bold.ttf`), then calls:
  ```python
  pdfmetrics.registerFontFamily(
      name,
      normal=name,
      bold=bold_name,
      italic=name,
      boldItalic=bold_name,
  )
  ```
- If the Bold TTF file is missing or unreadable, a warning is logged, recorded in `FONT_DIAGNOSTICS`, and `bold` falls back safely to `name` (`HAS_REAL_BOLD = False`) without crashing ReportLab.
- `get_pdf_font_status()` remains backward-compatible and exposes `font_name`, `bold_font_name`, `font_path`, `bold_font_path`, `has_real_bold`, `supports_rtl_unicode`, and `diagnostics`.

## 3. Mixed Regular/Bold RTL Shaping Preservation
- `_token_width()` measures bold tokens with `f"{font_name}-Bold"` when registered so line wrapping accounts for wider bold glyphs.
- `_bidi_reorder_line_with_bold()` preserves Phase 19.6 per-line shaping/wrapping and ensures `<b>...</b>` tags are never passed into `get_display()`, while accurately preserving `<b>...</b>` spans on mixed regular+bold lines (e.g., `<b>فرمول مصوب کارفرما:</b> P = E / (PSH × 0.76)`).
