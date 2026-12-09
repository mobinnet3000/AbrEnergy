# Phase 19.9 — Multilingual PDF Validation

## 1. Generated PDF Artifacts (`docs/reports/phase-19.9/evidence/`)
- `sample-report-fa.pdf` (`36,937` bytes)
- `sample-report-ar.pdf` (`36,514` bytes)
- `sample-report-en.pdf` (`25,753` bytes)

## 2. Font Embedding Inspection
Regex inspection of raw PDF streams confirmed:
- `sample-report-fa.pdf`: `BaseFonts=['AAAAAA+Vazirmatn-Bold', 'AAAAAA+Vazirmatn-Regular', 'Helvetica']`, `FontFile2=2`
- `sample-report-ar.pdf`: `BaseFonts=['AAAAAA+Vazirmatn-Bold', 'AAAAAA+Vazirmatn-Regular', 'Helvetica']`, `FontFile2=2`
- `sample-report-en.pdf`: `BaseFonts=['AAAAAA+Vazirmatn-Bold', 'AAAAAA+Vazirmatn-Regular', 'Helvetica']`, `FontFile2=2`

Both `Vazirmatn-Regular` and `Vazirmatn-Bold` are embedded as subsetted TrueType fonts (`/FontFile2`) in every PDF.

## 3. Visual Inspection Results
All three PDFs were rendered and visually inspected as page images:
- **Persian (`fa`)**: Title, Jalali/Gregorian date line, 4 KPI cards, Load Schedule table, Solar Array Sizing, Battery Storage Sizing, and multiline bulleted Engineering Notes render cleanly in Vazirmatn on a single A4 page. Bold headings, KPI values, total row (`جمع`, `5,280.0 Wh/day`), and mixed bold spans (`فرمول مصوب کارفرما:`, `3 عدد پنل استاندارد`) visibly render in **Vazirmatn-Bold**.
- **Arabic (`ar`)**: All Arabic labels (`المجموع`, `المعادلة المعتمدة:`, `3 لوح قياسي`, `ملاحظات هندسية وافتراضات الحساب:`) render cleanly in Vazirmatn Regular and Bold without wrapping overflow or glyph substitution.
- **English (`en`)**: Clean LTR layout, Vazirmatn Regular and Bold weights clearly distinct, no missing glyphs.
