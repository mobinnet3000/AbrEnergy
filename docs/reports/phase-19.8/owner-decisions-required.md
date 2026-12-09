# Phase 19.8 — Owner Decisions Required Before Implementation

Phase 19.8 is an audit-only phase. Implementation (Phase 19.9 / Docker & font provisioning) is **blocked** pending explicit owner approval on the following items:

1. **Font Selection & License Approval**:
   - **Recommended**: Approve **Vazirmatn** (Regular + Bold static TTFs) under **SIL Open Font License 1.1 (OFL-1.1)**.
   - **Alternative**: Approve **Noto Sans Arabic** (or **Noto Naskh Arabic**) under **SIL OFL 1.1** via Debian `fonts-noto-core`.
2. **Provisioning Method**:
   - **Recommended**: Bundle `Vazirmatn-Regular.ttf`, `Vazirmatn-Bold.ttf`, and `OFL.txt` in `AbrEnergy/apps/calculator/fonts/` (`< 1 MB`, 100% deterministic across Windows/Linux/CI, offline-safe).
   - **Alternative**: Install `fonts-noto-core` in `AbrEnergy/docker/Dockerfile` and `Dockerfile.dev` (`~42.5 MB` image size increase, no font binaries in Git).
3. **Requirements Pinning Authorization**:
   - Approve adding `reportlab`, `arabic-reshaper`, `python-bidi`, and `jdatetime` to `AbrEnergy/requirements/base.txt` (currently missing from `requirements/*.txt`).
4. **Bold Font Family Registration**:
   - Approve updating `pdf_service.py` to register both Regular and Bold weights via `pdfmetrics.registerFontFamily(...)` so `<b>...</b>` tags render in true Bold rather than Regular.
