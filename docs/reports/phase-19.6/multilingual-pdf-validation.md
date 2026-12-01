# Phase 19.6 — Multilingual PDF Validation (`fa`, `en`, `ar`)

## 1. Generated Artifacts
Generated using `generate_calculation_pdf(calc_data, lang=...)` with `Tahoma` (`C:\Windows\Fonts\tahoma.ttf`, `supports_rtl_unicode: True`):
- `docs/reports/phase-19.6/evidence/sample-report-fa.pdf` (`51,122` bytes, `%PDF-1.4`, 1 page)
- `docs/reports/phase-19.6/evidence/sample-report-en.pdf` (`37,376` bytes, `%PDF-1.4`, 1 page)
- `docs/reports/phase-19.6/evidence/sample-report-ar.pdf` (`50,060` bytes, `%PDF-1.4`, 1 page)

## 2. Inspection Checklist
| Check | `fa` | `en` | `ar` | Notes |
| --- | --- | --- | --- | --- |
| Header title & subtitle | Pass | Pass | Pass | Single-line `fa` title; LTR subtitle order preserved even with Persian city in `en`. |
| KPI summary banner | Pass | Pass | Pass | 4 cards aligned, 2-decimal battery capacity (`137.50 Ah`), `1,389.5 W`, `5,280 Wh/d`. |
| Load schedule table | Pass | Pass | Pass | `جمع`, `Total`, and `المجموع` all fit on 1 line; numeric columns aligned. |
| Solar & Battery KV tables | Pass | Pass | Pass | Approved formulas (`P = E / (PSH × 0.76)`, `B(Ah) = (1.25 × E × D) / V`) intact. |
| Notice box (`notice_html`) | Pass | Pass | Pass | Bullets `•` on right for `fa`/`ar`, logical top-to-bottom line order, periods on left. |
| Page boundaries & count | Pass | Pass | Pass | All 3 reports fit on 1 A4 page (`/Count 1`) with no clipping or overlap. |
