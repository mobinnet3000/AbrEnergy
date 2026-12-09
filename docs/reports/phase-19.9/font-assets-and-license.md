# Phase 19.9 — Official Vazirmatn Font Assets and License Verification

## 1. Upstream Source & Pinned Release
- **Repository**: `https://github.com/rastikerdar/vazirmatn`
- **Pinned Release Tag**: `v33.003` (published `2022-06-22T15:52:46Z`)
- **Official Release Archive URL**: `https://github.com/rastikerdar/vazirmatn/releases/download/v33.003/vazirmatn-v33.003.zip`
- **Release Archive Size**: `13,047,191` bytes
- **Release Archive SHA-256**: `0a9afd41967e6f57096a56a181a23f81a2b999b62f1f2a4e4b26736580854fdb`

## 2. Installed Assets (`AbrEnergy/apps/calculator/fonts/`)
Only static TTF weights (`fonts/ttf/Vazirmatn-Regular.ttf` and `fonts/ttf/Vazirmatn-Bold.ttf`) and the official license (`OFL.txt`) were extracted from the official release archive. No variable fonts or modified files were used.

| Filename | Archive Source Path | Size (bytes) | SHA-256 |
|---|---|---|---|
| `Vazirmatn-Regular.ttf` | `fonts/ttf/Vazirmatn-Regular.ttf` | `122,752` | `b69fd4c680b8f3f225feabcc655a2c585d97627b8f5f5c0f9985e894069f3a56` |
| `Vazirmatn-Bold.ttf` | `fonts/ttf/Vazirmatn-Bold.ttf` | `123,036` | `f635fdbea28f265de395ba83b4b1570dcf2f58d13c65469e61903b1c2d2ae723` |
| `OFL.txt` | `OFL.txt` | `4,391` | `17e355067c8284f47743a1ee3b1ef7ff684ff0601eda357f9353b10b3016ab31` |

## 3. Font Metadata & Glyph Coverage Verification
- **ReportLab `TTFont` inspection**:
  - `Vazirmatn-Regular.ttf`: `faceName=b'Vazirmatn-Regular'`, `familyName=b'Vazirmatn'`, `styleName=b'Regular'`, `cmap` glyphs: `812`
  - `Vazirmatn-Bold.ttf`: `faceName=b'Vazirmatn-Bold'`, `familyName=b'Vazirmatn'`, `styleName=b'Bold'`, `cmap` glyphs: `812`
- **Pillow `ImageFont` inspection**:
  - `Vazirmatn-Regular.ttf`: `('Vazirmatn', 'Regular')`
  - `Vazirmatn-Bold.ttf`: `('Vazirmatn', 'Bold')`
- **Glyph coverage check**: Zero missing glyphs across Persian alphabet (`ابپتثجچحخدذرزژسشصضطظعغفقکگلمنوهی`), Arabic letters (`أإؤئةىك`), Basic Latin (`A-Z`, `a-z`, `0-9`), Persian/Arabic digits, punctuation (`×•—()[].,:%/+=`), and `arabic_reshaper` output (Arabic Presentation Forms-A/B).

## 4. License Verification
- **License**: SIL Open Font License, Version 1.1 (`OFL.txt` preserved verbatim alongside the font binaries).
- **Copyright Notice**: `Copyright 2015 The Vazirmatn Project Authors (https://github.com/rastikerdar/vazirmatn)`
- **Compliance**: Bundling and redistributing unmodified `Vazirmatn-Regular.ttf` and `Vazirmatn-Bold.ttf` with software and embedding them in generated PDFs is explicitly permitted under SIL OFL 1.1, provided `OFL.txt` accompanies the font software.
