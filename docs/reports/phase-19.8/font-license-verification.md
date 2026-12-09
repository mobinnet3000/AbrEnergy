# Phase 19.8 — Font License & Redistribution Verification

## 1. Verification Methodology
All license claims below were verified against authoritative upstream sources (official GitHub repositories, Debian package metadata, and the SIL Open Font License 1.1 specification). Unverified or proprietary fonts are explicitly marked as ineligible for Docker redistribution.

## 2. Verified License Matrix

### 2.1 Vazirmatn — **VERIFIED (SIL OFL 1.1)**
- **Authoritative Source**: `https://github.com/rastikerdar/vazirmatn` (`OFL.txt`)
- **Copyright Notice**: `Copyright 2015 The Vazirmatn Project Authors (https://github.com/rastikerdar/vazirmatn)`
- **License**: **SIL Open Font License, Version 1.1 (OFL-1.1)**
- **Permission to Use**: Yes — free for commercial and non-commercial use.
- **Permission to Redistribute Binary**: Yes — bundling `.ttf` binaries in the repository/Docker image and embedding subsets in generated PDFs is explicitly permitted.
- **Attribution / Notice Requirements**:
  - Must retain the original copyright notice and the full text of `OFL.txt` alongside redistributed font files (e.g., `AbrEnergy/apps/calculator/fonts/OFL.txt`).
- **Additional Restrictions**:
  - The font software may **not** be sold by itself as a standalone product (bundling inside software/PDFs is permitted).
  - Modified derivatives must also use SIL OFL 1.1 and must not use any Reserved Font Name (if declared) without written permission.

### 2.2 Noto Sans Arabic & Noto Naskh Arabic — **VERIFIED (SIL OFL 1.1)**
- **Authoritative Source**: `https://github.com/notofonts/arabic` and Debian `fonts-noto-core`
- **License**: **SIL Open Font License, Version 1.1 (OFL-1.1)** (build scripts under Apache 2.0)
- **Permission to Use**: Yes — commercial and non-commercial use permitted.
- **Permission to Redistribute Binary**: Yes — via `apt-get install fonts-noto-core` or bundling with `OFL.txt`.
- **Attribution / Notice Requirements**: Retain upstream copyright notice and `OFL.txt` (handled automatically by `/usr/share/doc/fonts-noto-core/copyright` when installed via Debian `apt`, or by including `OFL.txt` if bundled).
- **Additional Restrictions**: Same OFL-1.1 rules (no standalone sale; derivatives under OFL-1.1).

### 2.3 DejaVu Sans — **VERIFIED (Permissive Mixed License)**
- **Authoritative Source**: Debian `fonts-dejavu-core` (`/usr/share/doc/fonts-dejavu-core/copyright`) and DejaVu project
- **License**: **Bitstream Vera Fonts License** (base glyphs) + **Public Domain** (DejaVu additions) + **Arev Fonts License** (imported glyphs).
- **Permission to Use & Redistribute**: Yes — permitted with preservation of copyright notices and prohibition on standalone sale or using "Bitstream Vera" trademark for modified versions.

### 2.4 Tahoma — **PROPRIETARY (NOT REDISTRIBUTABLE)**
- **Source**: Microsoft Windows (`%WINDIR%\Fonts\tahoma.ttf`)
- **License**: Proprietary (Microsoft / Ascender Corp).
- **Redistribution Status**: **Prohibited** — must never be copied into the repository or Docker images.
