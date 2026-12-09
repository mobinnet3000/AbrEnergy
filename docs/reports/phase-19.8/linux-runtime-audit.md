# Phase 19.8 — Linux & Docker Runtime Audit

## 1. Inspected Deployment Files
- `AbrEnergy/docker/Dockerfile`
- `AbrEnergy/docker/Dockerfile.dev`
- `AbrEnergy/docker-compose.yml`
- `AbrEnergy/docker-compose.prod.yml`
- `AbrEnergy/requirements/base.txt`
- `AbrEnergy/requirements/production.txt`
- `AbrEnergy/requirements/dev.txt`
- `AbrEnergy/scripts/entrypoint.sh`
- `AbrEnergy/config/settings/base.py`

## 2. Environment & Docker Availability Limitation
- **Host OS**: Windows (`Python 3.14.6`).
- **Docker CLI**: `docker` is **not installed/available** on this host (`docker --version` exited with code 1 / CommandNotFoundException).
- Per Phase 19.8 rules, Docker was not installed and no Linux runtime test was fabricated or claimed. All Linux/Docker findings below are derived from static inspection of the repository's Docker and requirements files.

## 3. Deployment Configuration Findings

| Attribute | Production (`Dockerfile` / `docker-compose.prod.yml`) | Development (`Dockerfile.dev` / `docker-compose.yml`) |
|---|---|---|
| Base Image | `python:3.12-slim` (Debian-based) | `python:3.12-slim` (Debian-based) |
| Installed Font Packages | `fonts-dejavu-core` (via `apt-get` at build time) | **None** |
| Available Font Paths | `/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf` (expected from `fonts-dejavu-core`) | None (falls back to ReportLab `Helvetica`) |
| Installation Timing | Build time (`RUN apt-get update && apt-get install ...`) | N/A |
| Container User | **root** (no `USER` directive in `Dockerfile`) | **root** (no `USER` directive in `Dockerfile.dev`) |
| Font Cache Refresh (`fc-cache`) | Not explicitly run; ReportLab/Pillow load `.ttf` files by direct path | Not run |
| Bundled Project Fonts | None (`apps/calculator/fonts/` and `static/fonts/` do not exist) | None |
| Network Access During Build | Required for `apt-get` and `pip install` | Required for `apt-get` and `pip install` |
| Reproducibility | `python:3.12-slim` and `apt-get` packages are unpinned; `pip` uses `>=x.y,<x.z` ranges | Same |

## 4. Critical Packaging Gap Discovered
Inspection of `AbrEnergy/requirements/base.txt`, `AbrEnergy/requirements/production.txt`, and `AbrEnergy/requirements/dev.txt` revealed that **none of them list**:
- `reportlab`
- `arabic-reshaper`
- `python-bidi`
- `jdatetime`

Only `Pillow>=10.3,<10.4` is listed. Because `AbrEnergy/apps/calculator/pdf_service.py` and `card_image.py` import `reportlab`, `arabic_reshaper`, `bidi`, and `jdatetime` at module top-level, a clean Docker build from `AbrEnergy/docker/Dockerfile` or `Dockerfile.dev` would raise `ModuleNotFoundError` when importing the PDF/card services unless those Python packages are added to `requirements/base.txt` (and `production.txt` if kept separate).

## 5. Summary of Linux Font Risks
1. **Production Typography**: `fonts-dejavu-core` provides `DejaVuSans.ttf`, which avoids missing-glyph crashes but has rudimentary Persian/Arabic shaping and kerning compared to modern Persian/Arabic typefaces.
2. **Development Container Gap**: `Dockerfile.dev` lacks `fonts-dejavu-core`, causing `pdf_service.py` to fall back to `Helvetica` (broken Persian/Arabic rendering).
3. **Missing Bold Font**: Neither `Dockerfile` nor `pdf_service.py` provisions or registers a Bold TTF family in ReportLab.
4. **Cross-Environment Metric Drift**: Windows uses `Tahoma` while Linux uses `DejaVuSans`, causing different line-wrap widths.
