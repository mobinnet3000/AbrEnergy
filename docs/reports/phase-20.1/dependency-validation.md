# Phase 20.1 — Dependency Validation

## 1. Requirements Inspection
Checked `AbrEnergy/requirements/base.txt`, `AbrEnergy/requirements/production.txt`, and `AbrEnergy/requirements/dev.txt`:
- `reportlab>=4.2,<5.2` (installed locally: `5.1.0`)
- `arabic-reshaper>=3.0,<4.0` (installed locally: `3.1.0`)
- `python-bidi>=0.6,<0.7` (installed locally)
- `jdatetime>=5.0,<6.1` (installed locally)
- `Pillow>=10.3,<10.4` (installed locally on Python 3.14: `12.3.0`; Docker targets Python 3.12)

## 2. Findings & Closure Review Update (2026-12-02)
- All 4 PDF/RTL/Jalali runtime dependencies added in Phase 19.9 are present in both `base.txt` and `production.txt` with matching version bounds and no duplicate entries.
- `dev.txt` inherits `base.txt` via `-r base.txt`.
- No unrelated dependency upgrades were performed.
- **Pillow Mismatch (Local vs Declared)**: Local Windows host runs `Python 3.14.6` with `Pillow 12.3.0`, which is **outside** the declared constraint `Pillow>=10.3,<10.4` (targeted at `python:3.12-slim` in Docker). Testing with `Pillow 10.3.x` on Python 3.12 remains **BLOCKED / NOT VERIFIED** until Docker/CI execution.
- **`pip check` Output**: Exited with code `1` on the local Windows host: `django-versatileimagefield 3.1 requires python-magic, which is not installed.` (Linux Dockerfiles install `libmagic1`, and `base.txt`/`production.txt` declare `python-magic>=0.4.27,<0.5`).
- **Missing `openpyxl` in Requirements**: `city_import_service.py` imports `openpyxl` (locally `3.1.5`), which is **not** declared in `requirements/base.txt` or `requirements/production.txt`. If `import_iran_cities` is executed in a production Docker container, `openpyxl` must be added to `requirements/base.txt` and `requirements/production.txt`.
