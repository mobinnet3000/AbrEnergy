# Phase 19.6 — RTL Multiline Notice Fix

## 1. Implemented Pipeline (`_shape_rtl_html` & `_wrap_tokens`)
Located in `AbrEnergy/apps/calculator/pdf_service.py`:
1. **Explicit Break Splitting**: Splits input on `<br/>`, `<br>`, `<br />`, `\r\n`, and `\n` before any bidi processing, preserving empty lines for consecutive `<br/><br/>`.
2. **Safe Inline HTML Parsing**: Parses `<b>...</b>` spans into `(text, is_bold)` segments and unescapes HTML entities (`html.unescape`) before glyph measurement/shaping so HTML tags are never passed into `get_display()`.
3. **Logical-Order Glyph Reshaping**: Applies `arabic_reshaper.reshape()` per segment while keeping logical word order intact.
4. **Width-Aware Logical Line Wrapping**: `_wrap_tokens()` wraps `(word, is_bold)` tokens against `max_width` using `pdfmetrics.stringWidth(candidate, font_name, font_size)` **before** bidi reordering.
5. **Per-Line Bidi Reordering**: Calls `get_display(plain_line, base_dir=base_dir)` on each wrapped visual line (`base_dir="R"` for `fa`/`ar`, `base_dir="L"` for `en` containing RTL dynamic text).
6. **Safe XML Escaping & Restoration**: Escapes `&`, `<`, `>` via `html.escape(..., quote=False)` (protecting dynamic appliance/city names from ReportLab XML parser errors) and restores `<b>...</b>` on bold lines, joining final lines with `<br/>`.

## 2. Call Sites Updated
- `header_table` title (`max_width=505`) and subtitle (`max_width=505`)
- `app_table` headers, appliance names (`is_html=False`, `max_width=164`), `total_row_label` (`max_width=164`), `total_badge` (`max_width=36`)
- `solar_table` and `battery_table` KV labels (`max_width=146`) and values (`max_width=349`)
- `notice_table` (`notice_html`, `font_size=7.5`, `max_width=505`)
- `fa(text)` preserved as public API delegating to `_shape_rtl_html(...)`.
