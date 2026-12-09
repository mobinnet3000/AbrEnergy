# Phase 19.8 — Visual & Technical Validation Matrix

## 1. Baseline Evidence
- `docs/reports/phase-19.6/evidence/sample-report-fa.pdf` (`51,122` bytes, `Tahoma`)
- `docs/reports/phase-19.6/evidence/sample-report-en.pdf` (`37,376` bytes, `Tahoma`)
- `docs/reports/phase-19.6/evidence/sample-report-ar.pdf` (`50,060` bytes, `Tahoma`)

## 2. Reproducible Test Corpus & Acceptance Criteria

| Category | Test Case | Expected Visual & Technical Result |
|---|---|---|
| **Persian (`fa`)** | Connected letters (`گ چ پ ژ ک ی`) | Proper medial/initial/final joining, no isolated boxes |
| **Persian (`fa`)** | ZWNJ / half-space (`می‌شود`, `برنامه‌ریزی`) | Preserved word boundary without breaking glyph shaping |
| **Persian (`fa`)** | Numerals & units (`620 W`, `48V`, `5,280 Wh/d`) | Crisp alignment, no digit reversal |
| **Persian (`fa`)** | Mixed Persian + English (`AbarEnergy`, `Panel Count = ceil(...)`) | Logical bidi order, no reversed English words |
| **Persian (`fa`)** | Multiline engineering notices (`notice_html`) | Bullets `•` on right, top-to-bottom line order, periods on left |
| **Persian (`fa`)** | Bold text (`<b>...</b>`) | Distinct Bold weight (`Vazirmatn-Bold` embedded) |
| **Persian (`fa`)** | Punctuation & parentheses (`(Fridge & Freezer)`) | Properly mirrored/positioned RTL parentheses |
| **Arabic (`ar`)** | Connected Arabic letters & diacritics | Clean joining and diacritic placement |
| **Arabic (`ar`)** | Mixed Arabic & numeric content (`48 فولت`, `12 فولت`) | Correct LTR number runs inside RTL sentences |
| **Arabic (`ar`)** | Long text & wrapping | Logical top-to-bottom wrap, no clipped cells |
| **Arabic (`ar`)** | Bold text (`<b>ملاحظات هندسية...</b>`) | Distinct Bold weight |
| **Arabic (`ar`)** | Table header `المجموع` in `50pt` column | Fits on 1 single line (`blPara.lines == 1`) |
| **English (`en`)** | Latin text, numbers, engineering units | Clean Roboto/Noto Latin typography, `Wh/d`, `kWh`, `PSH` |
| **English (`en`)** | English report with Persian/Arabic dynamic data (`city="تهران"`) | LTR subtitle order preserved (`base_dir="L"`), Persian city shaped |
| **PDF Technical** | Font embedding | `/FontFile2` subset present for Regular and Bold; `Helvetica` unused in content |
| **PDF Technical** | Page count & layout | Standard 2-appliance report fits on 1 A4 page (`/Count 1`) |
| **PDF Technical** | Searchable text / no missing glyphs | Valid `/ToUnicode` map; zero tofu (`□`) glyphs in rendered PNG/PDF |
| **Linux Container** | `get_pdf_font_status()` in Docker | `supports_rtl_unicode is True`, expected Linux/bundled font path |
