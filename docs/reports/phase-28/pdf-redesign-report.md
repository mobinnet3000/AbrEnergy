# Phase 28 — PDF Redesign Report

## 1. Problems in Previous PDF Output
- Exposed internal engineering formulas (`P = E / (PSH × 0.76)`, `B = (1.25 × E × D) / V`), coefficients (`0.76`, `1.25`), and raw numeric city PSH (`PSH = 5.00 hours/day`).
- Displayed `panel_count` text/numbers.
- Lacked the official AbarEnergy logo, `SiteSettings.site_url` branding, environmental estimate section, and isometric solar building visualization.

## 2. Phase 28 Redesign (`AbrEnergy/apps/calculator/pdf_redesign.py` & `pdf_service.py`)
- **Unified Presenter**: Consumes `build_public_calculation_summary(calc_data, lang)` from `output_presenter.py`.
- **2-Page Executive Layout**:
  - **Page 1**: Branded header with official AbarEnergy logo (`SiteSettings.logo` or bundled `abar-energy-logo.png`), localized brand name, `site_url`, date (Jalali for `fa`, Gregorian for `en`/`ar`), 3-card KPI banner (Daily Consumption, Recommended Solar Capacity, Battery Bank), Electrical Load Schedule table, and Recommended System & Equipment table.
  - **Page 2**: Solar Zone Classification (zone name & description only, no raw PSH), Documented Environmental Impact Estimate (Ember/OWID 2025 + US EPA, only when available), and full-width vector **Isometric Solar Building** (`build_isometric_reportlab_drawing`) showing user equipment and 2/4/8/12 rooftop panels at ~30° tilt.
  - **Footer**: Brand name, `site_url`, and page number on every page.
- **RTL & Multilingual Support**: Preserves `Vazirmatn` font registration, `arabic_reshaper`, `python-bidi`, and RTL column ordering for `fa`/`ar`, and LTR for `en`.
- **OS Limitation**: Verified on Windows (`sample-report-fa.pdf`, `sample-report-en.pdf`, `sample-report-ar.pdf`); Linux production container font rendering was not executed in this local run.
