# Phase 19.6 — Changed Files

## Modified Files
- `AbrEnergy/apps/calculator/pdf_service.py` — Added `_wrap_tokens()` and `_shape_rtl_html()` for HTML-safe, width-aware RTL multiline shaping; updated `fa()`, `_format_text()`, `txt()`, `style_title` (`14pt`), `app_table` column widths (`50pt` index/total column, `178pt` name column), and table/notice `max_width` parameters.

## Added Files
- `AbrEnergy/apps/calculator/tests/test_phase19_6_pdf_rtl.py` — Regression tests for multiline RTL notices, mixed-script wrapping, HTML escaping, Arabic table layout (`المجموع`), and trilingual PDF generation.
- `docs/reports/phase-19.6/` — Phase 19.6 reports and `evidence/` PDFs.

## Preserved Scope
- Zero changes to engineering formulas, battery voltages, PSH mapping, RBAC, frontend code, or Phase 19.5 reports.
- All pre-existing modified and untracked repository files preserved.
