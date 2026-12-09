# Phase 19.9 — Python Dependency Audit & Changes

## 1. Runtime Import Audit
All occurrences of the four packages flagged in Phase 19.8 were verified across `AbrEnergy/apps/` and `AbrEnergy/config/`:

| Package | Imported In | Purpose | Required In |
|---|---|---|---|
| `reportlab` | `apps/calculator/pdf_service.py` | PDF engineering report generation | `base.txt` & `production.txt` |
| `arabic-reshaper` | `apps/calculator/pdf_service.py`, `apps/calculator/card_image.py` | Persian/Arabic contextual glyph shaping | `base.txt` & `production.txt` |
| `python-bidi` | `apps/calculator/pdf_service.py`, `apps/calculator/card_image.py` | Unicode Bidirectional (RTL/LTR) reordering | `base.txt` & `production.txt` |
| `jdatetime` | `apps/calculator/pdf_service.py`, `apps/calculator/card_image.py` | Solar Hijri (Jalali) date formatting | `base.txt` & `production.txt` |

## 2. Changes Applied
- `AbrEnergy/requirements/base.txt` (also inherited by `requirements/dev.txt` via `-r base.txt`)
- `AbrEnergy/requirements/production.txt` (does not include `-r base.txt`, so updated directly to stay consistent)

Added:
```text
reportlab>=4.2,<5.2
arabic-reshaper>=3.0,<4.0
python-bidi>=0.6,<0.7
jdatetime>=5.0,<6.1
```

## 3. Compatibility & Scope Notes
- Tested locally with `reportlab==5.1.0`, `arabic-reshaper==3.1.0`, `python-bidi==0.6.12`, `jdatetime==6.0.1`, `Pillow==12.3.0`, `Django==5.2.16`.
- Compatible with `Pillow>=10.3,<10.4` already pinned in `base.txt` and `production.txt` and Python `3.12-slim` in Docker.
- No unrelated packages were upgraded or modified.
