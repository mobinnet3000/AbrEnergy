# Phase 19.8 — Candidate Font Technical Comparison

## 1. Evaluation Criteria & Context
`AbrEnergy/apps/calculator/pdf_service.py` currently uses a **single** registered font family (`PERSIAN_FONT_NAME`) for all three report locales (`fa`, `ar`, `en`), including mixed Persian/Arabic text, Latin engineering units (`Wh/d`, `kWh`, `PSH`), formulas (`P = E / (PSH × 0.76)`), and bold headings/KPIs.

## 2. Candidate Comparison Matrix

| Criterion | Vazirmatn (Recommended) | Noto Sans Arabic | Noto Naskh Arabic | DejaVu Sans (Current Linux) | Tahoma (Current Windows) |
|---|---|---|---|---|---|
| **Persian coverage** | Excellent — purpose-built for Persian (`گ چ پ ژ ک ی`, ZWNJ/half-space, Persian/Latin numerals) | Very good — full Arabic/Persian Unicode blocks | Very good — traditional Naskh Persian/Arabic glyphs | Basic — functional Arabic presentation forms, weak kerning/proportions | Good — standard Windows Persian/Arabic |
| **Arabic coverage** | Excellent — full Arabic letters, diacritics, and shaping | Excellent — Google Noto standard Arabic | Excellent — editorial/Naskh Arabic | Basic — rudimentary Arabic shaping | Good |
| **English / Latin coverage** | Excellent — integrates Google **Roboto** Latin glyphs (`A–Z`, `a–z`, `0–9`, symbols) in standard builds (non-NL) | Good — includes Basic Latin (`A–Z`, `a–z`, `0–9`) | Limited/Unverified for full `en` report styling (Naskh is Arabic-first; requires visual check) | Excellent — comprehensive Latin/Unicode | Excellent |
| **Bold support** | Yes — `Vazirmatn-Regular.ttf` + `Vazirmatn-Bold.ttf` (static weights Thin–Black) | Yes — `NotoSansArabic-Regular.ttf` + `NotoSansArabic-Bold.ttf` | Yes — `NotoNaskhArabic-Regular.ttf` + `NotoNaskhArabic-Bold.ttf` | Yes — `DejaVuSans.ttf` + `DejaVuSans-Bold.ttf` | Yes — `tahoma.ttf` + `tahomabd.ttf` |
| **ReportLab compatibility** | High — standard static TTF; works with `TTFont` + `registerFontFamily` | High — standard static TTF | High — standard static TTF | High (already tested on Linux) | High (tested on Windows) |
| **RTL pipeline compatibility** | High — compatible with `arabic_reshaper` + `python-bidi` | High — compatible with `arabic_reshaper` + `python-bidi` | High — compatible with `arabic_reshaper` + `python-bidi` | Functional, inferior typography | High |
| **License** | **SIL OFL 1.1** (Verified) | **SIL OFL 1.1** (Verified) | **SIL OFL 1.1** (Verified) | **Bitstream Vera + Public Domain + Arev** (Verified) | **Proprietary (Microsoft)** — NOT redistributable |
| **Docker compatibility** | Not in Debian 12 Bookworm `apt`; best bundled in repo (`apps/calculator/fonts/`) or fetched with SHA-256 check | In Debian Bookworm via `apt-get install fonts-noto-core` | In Debian Bookworm via `apt-get install fonts-noto-core` | In Debian Bookworm via `fonts-dejavu-core` | Incompatible (Windows-only) |
| **Maintenance** | Active upstream (`rastikerdar/vazirmatn`), stable releases | Active upstream (`notofonts/arabic` / Debian `fonts-noto-core`) | Active upstream (`notofonts/arabic` / Debian `fonts-noto-core`) | Mature / low-churn Debian package | OS-managed |
| **File size impact** | **~0.4–0.8 MB** total for Regular + Bold static TTFs | **~42.5 MB** installed (`~11.9 MB` download) via `fonts-noto-core` | **~42.5 MB** installed via `fonts-noto-core` | ~5 MB installed (`fonts-dejavu-core`) | N/A |

## 3. Assessment Summary
1. **Vazirmatn (Static Regular + Bold)** is the strongest technical fit:
   - Purpose-built Persian/Arabic typography + integrated Roboto Latin glyphs in a single font file.
   - Tiny footprint (<1 MB for Regular + Bold) when bundled in `AbrEnergy/apps/calculator/fonts/`.
   - **100% cross-environment determinism**: Windows, macOS, Linux dev, and Linux prod all render with identical glyph metrics (`stringWidth`), eliminating Windows-vs-Linux line-wrapping drift.
   - Already listed as priority #1 in both `pdf_service.py` and `card_image.py`.
2. **Noto Sans Arabic** (via `fonts-noto-core`) is a viable, OS-packaged alternative/fallback, at the cost of ~42.5 MB image size and slightly different Latin/Arabic proportions across Windows vs. Linux if not bundled.
3. **Tahoma** cannot be used in Linux/Docker due to proprietary licensing.
4. **DejaVu Sans** should remain only as a last-resort fallback.
