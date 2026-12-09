# Phase 19.9 — Changed Files & Git Safety

## 1. Git Branch & HEAD
- Branch: `master`
- HEAD: `098c0f7f2bc3dafa5191f95eaec5c904436f1b7a`
- Commit / Push: **None** (no commit or push performed)

## 2. Modified Files
- `AbrEnergy/apps/calculator/pdf_service.py` — Unified font discovery (`get_font_family_candidates`), `registerFontFamily` for Regular + Bold, safe duplicate registration, diagnostics, mixed bold+regular RTL span preservation.
- `AbrEnergy/apps/calculator/card_image.py` — Shared font discovery via `get_font_family_candidates()` and `get_card_font_status()`.
- `AbrEnergy/requirements/base.txt` — Added `reportlab`, `arabic-reshaper`, `python-bidi`, `jdatetime`.
- `AbrEnergy/requirements/production.txt` — Added `reportlab`, `arabic-reshaper`, `python-bidi`, `jdatetime`.
- `AbrEnergy/docker/Dockerfile.dev` — Added `fonts-dejavu-core` fallback package.

## 3. New Files
- `AbrEnergy/apps/calculator/fonts/Vazirmatn-Regular.ttf`
- `AbrEnergy/apps/calculator/fonts/Vazirmatn-Bold.ttf`
- `AbrEnergy/apps/calculator/fonts/OFL.txt`
- `AbrEnergy/apps/calculator/tests/test_phase19_9_pdf_fonts.py`
- `docs/reports/phase-19.9/*` (reports and evidence)

## 4. Pre-existing Uncommitted Work Preserved
- `docs/reports/phase-19.8/` remains untouched.
- No unrelated files were modified or deleted; no destructive Git commands were used.
