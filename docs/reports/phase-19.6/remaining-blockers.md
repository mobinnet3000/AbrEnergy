# Phase 19.6 — Remaining Blockers

## 1. Linux Container Persian/Arabic Font Provisioning (Carried from Phase 19.5)
- **Status**: Unchanged / Blocked on owner asset decision.
- **Details**: `AbrEnergy/docker/Dockerfile` installs `fonts-dejavu-core` (`DejaVuSans.ttf`). While `DejaVuSans.ttf` supports basic Arabic presentation forms and avoids missing-glyph crashes, it does not provide production-grade Persian/Arabic typography compared to licensed fonts such as **Vazirmatn** (SIL OFL 1.1) or **Noto Sans Arabic**.
- **Scope Compliance**: Per Phase 19.6 rules, no new font binary was downloaded or added to the repository, and Linux font support is not claimed to be fully solved in this phase.
- **Owner Action Required**: Approve bundling `Vazirmatn-Regular.ttf` in `AbrEnergy/apps/calculator/fonts/` or mounting/installing a licensed font via `ABAR_PDF_FONT_PATH` / `settings.PDF_FONT_PATH`.
