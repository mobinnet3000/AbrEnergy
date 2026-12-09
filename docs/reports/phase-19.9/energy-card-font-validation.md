# Phase 19.9 — Energy Card Font Validation

## 1. Font Discovery Consistency
Verified via `get_card_font_status()` vs `get_pdf_font_status()`:
- `regular_family`: `Vazirmatn`
- `regular_path`: `AbrEnergy/apps/calculator/fonts/Vazirmatn-Regular.ttf`
- `bold_path`: `AbrEnergy/apps/calculator/fonts/Vazirmatn-Bold.ttf`

Both `card_image.py` and `pdf_service.py` resolve the exact same bundled Vazirmatn Regular and Bold files via `get_font_family_candidates()`.

## 2. Rendered PNG Evidence (`docs/reports/phase-19.9/evidence/`)
- `energy-card-fa.png` (`53,524` bytes, `1200x675`)
- `energy-card-ar.png` (`47,907` bytes, `1200x675`)
- `energy-card-en.png` (`45,206` bytes, `1200x675`)

Visual inspection of `energy-card-fa.png`, `energy-card-ar.png`, and `energy-card-en.png` confirmed crisp Vazirmatn Regular and Bold typography, proper RTL alignment and shaping for Persian/Arabic, and clean LTR rendering for English.
