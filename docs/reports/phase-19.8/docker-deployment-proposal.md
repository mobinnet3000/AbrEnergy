# Phase 19.8 — Docker & Application Deployment Proposal (Read-Only Recommendation)

> **Important:** This document is a technical proposal for a future implementation phase. **No files were modified in Phase 19.8.**

## 1. Recommended Default Option (Awaiting Owner Approval)
- **Primary Font Family**: **Vazirmatn** (Static Regular + Bold: `Vazirmatn-Regular.ttf`, `Vazirmatn-Bold.ttf`)
- **Verified License**: **SIL Open Font License 1.1 (OFL-1.1)** (`OFL.txt` included alongside binaries)
- **Provisioning Strategy**: Bundle `Vazirmatn-Regular.ttf`, `Vazirmatn-Bold.ttf`, and `OFL.txt` in `AbrEnergy/apps/calculator/fonts/` (total < 1 MB), and retain `fonts-dejavu-core` in `AbrEnergy/docker/Dockerfile` (and add to `Dockerfile.dev`) as a system-level fallback.

### Alternative Option (OS-Packaged Only, No Repo Binaries)
If the owner prefers **zero font binaries in Git**, install `fonts-noto-core` in `AbrEnergy/docker/Dockerfile` and `AbrEnergy/docker/Dockerfile.dev` (`~42.5 MB` installed) to provide `/usr/share/fonts/truetype/noto/NotoSansArabic-Regular.ttf` and `NotoSansArabic-Bold.ttf`. Note that Windows dev will still resolve `Tahoma` unless Vazirmatn or Noto is also installed/configured locally, so cross-OS line-wrapping metrics will differ.

## 2. Intended Changes for Future Implementation Phase (Not Applied)

### 2.1 Bundled Font Assets (Option A — Recommended)
Add to `AbrEnergy/apps/calculator/fonts/`:
- `Vazirmatn-Regular.ttf` (pinned upstream release, SHA-256 verified)
- `Vazirmatn-Bold.ttf` (pinned upstream release, SHA-256 verified)
- `OFL.txt` (verbatim SIL OFL 1.1 license + copyright notice)

### 2.2 Python Dependencies (`AbrEnergy/requirements/base.txt`)
Pin and add the missing runtime PDF/card dependencies discovered in this audit:
- `reportlab` (e.g., `>=4.2,<5.2` or pinned `5.1.0` matching tested environment)
- `arabic-reshaper` (e.g., `>=3.0,<3.2`)
- `python-bidi`
- `jdatetime`

### 2.3 Dockerfile Changes (`AbrEnergy/docker/Dockerfile` & `Dockerfile.dev`)
- **`Dockerfile`**: Keep `fonts-dejavu-core` as fallback; optionally add `fonts-noto-core` if Option B is chosen instead of bundling Vazirmatn. Consider adding a non-root `USER` in a dedicated hardening phase.
- **`Dockerfile.dev`**: Add `fonts-dejavu-core` (and `libmagic1` if needed) so dev containers never fall back to Latin-only `Helvetica`.
- **Network / Air-Gapped Builds**: Bundling Vazirmatn in `apps/calculator/fonts/` requires **zero** external network access for the primary font at Docker build time or runtime.

### 2.4 Font Registration Strategy (`AbrEnergy/apps/calculator/pdf_service.py`)
Extend `_init_fonts()` without duplicating rendering logic:
1. Resolve a `(font_name, regular_path, bold_path)` tuple instead of a single path.
2. Register `TTFont(font_name, regular_path)`.
3. If `bold_path` exists, register `TTFont(f"{font_name}-Bold", bold_path)` and call:
   ```python
   pdfmetrics.registerFontFamily(
       font_name,
       normal=font_name,
       bold=f"{font_name}-Bold",
       italic=font_name,
       boldItalic=f"{font_name}-Bold",
   )
   ```
4. Emit a clear `logger.warning(...)` if `ABAR_PDF_FONT_PATH` or `settings.PDF_FONT_PATH` is set but does not exist on disk, before falling back.
5. Keep `DejaVuSans` -> `Helvetica` fallback chain intact.

### 2.5 `card_image.py` Alignment
- Allow `ABAR_PDF_FONT_BOLD_PATH` (optional) or keep `Vazirmatn-Regular.ttf` / `Vazirmatn-Bold.ttf` in `apps/calculator/fonts/` (already checked first by `_find_font()`).

## 3. Build-Time & Runtime Verification
- **Build-time**: Run a Docker build check verifying `get_pdf_font_status()` returns `supports_rtl_unicode: True` and `font_name: "Vazirmatn"` (or `"NotoSansArabic"`).
- **Runtime**: Run `pytest apps/calculator/tests/test_phase19_6_pdf_rtl.py` inside the built Linux container and inspect generated PDFs for embedded `/FontFile2` subsets (`Vazirmatn` + `Vazirmatn-Bold`).

## 4. Rollback Strategy
- Set `ABAR_PDF_FONT_PATH=/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf` in `.env` / `docker-compose.prod.yml` to immediately revert to `DejaVuSans` without rebuilding the image, or revert the `fonts/` + `pdf_service.py` commit.
