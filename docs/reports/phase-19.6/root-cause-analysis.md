# Phase 19.6 — Root Cause Analysis

## 1. Inspected Components
- `AbrEnergy/apps/calculator/pdf_service.py`
- `AbrEnergy/apps/calculator/card_image.py` (uses Pillow `ImageDraw.text` single-line rendering; unaffected by ReportLab `Paragraph` multiline wrapping)
- Existing tests: `test_phase19_4_remediation.py`, `test_engineering_calculator.py`, `test_phase16_solar_sizing.py`
- Phase 19.5 validation evidence: `docs/reports/phase-19.5/pdf-validation-report.md`

## 2. Exact Execution Order Before Remediation
In `AbrEnergy/apps/calculator/pdf_service.py` prior to Phase 19.6:
1. **HTML notice template formatting**: `s["notice_html"].format(pp=...)` produced a single multiline HTML string starting with `<b>...</b><br/>• ...`.
2. **Direct `fa()` / `get_display()` call**: `txt(...)` -> `_format_text(...)` -> `fa(s)` executed:
   - `arabic_reshaper.reshape(str(text))` on the entire HTML string (including `<b>`, `</b>`, `<br/>`).
   - `get_display(reshaped)` **without** `base_dir`, **before** splitting `<br/>` and **before** ReportLab word wrapping.
3. **ReportLab `Paragraph` parsing & wrapping**: `Paragraph(shaped_html, style_notice)` parsed `<br/>` and wrapped long lines left-to-right.
4. **ReportLab rendering**: `doc.build(elements)` rendered the pre-reversed lines.

## 3. Confirmed Root Causes
1. **Auto-detected `base_dir='L'` due to `<b>` tag**:
   - Because `notice_html` starts with `<b>`, `python-bidi`'s `get_display()` saw `'b'` (a strong LTR character) as the first strong character and selected `base_dir='L'` for the entire multiline string.
   - As a result, leading RTL bullets (`•`) were placed on the **left** instead of the **right**, and mixed RTL/LTR runs were reordered as LTR.
   - Moreover, passing `<b>` and `</b>` directly into `get_display(..., base_dir='R')` corrupts the tags themselves (e.g., `<b>` -> `(b>`, `</b>` -> `/>`).
2. **Whole-string `get_display()` before ReportLab line wrapping**:
   - `get_display()` reverses an RTL sentence into visual left-to-right order (start of sentence at the right end of the string, end of sentence at the left end).
   - ReportLab's `Paragraph` wraps strings from **left to right** (index `0` onward). Consequently, whenever a line exceeded the container width (such as `title` at `524.77pt > 507pt` or wrapped bullets in `notice_html`), ReportLab placed the **end** of the sentence on line 0 and the **beginning** of the sentence (e.g. `ابر` in `fa` title, or `• ...` in notices) on line 1.
3. **Arabic `المجموع` wrapping in 38pt table column**:
   - In `app_table`, `col_idx` had width `38pt`. ReportLab's default cell padding is `6pt` left + `6pt` right (`12pt` total), leaving only `26pt` of inner text width.
   - Measured with `pdfmetrics.stringWidth` in `Tahoma 8.5pt`, `المجموع` requires `29.5pt` (`> 26pt`), forcing it to wrap onto 2 lines (`fa` `جمع` is `15.7pt` and `en` `Total` is `18.8pt`, both fitting on 1 line).
4. **LTR report with RTL dynamic data (`en` subtitle with Persian city)**:
   - When `lang == "en"` and `city` contained Persian characters (e.g. `تهران`), `_ARABIC_SCRIPT_RE.search(s)` triggered RTL shaping with `base_dir='R'`, reversing the English subtitle segment order. Setting `base_dir = "R" if lang in ("fa", "ar") else "L"` resolves this cleanly.
