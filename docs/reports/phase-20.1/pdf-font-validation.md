# Phase 20.1 — PDF & Energy Card Font Validation

## 1. Bundled Font Assets & SHA-256 Checksums
Location: `AbrEnergy/apps/calculator/fonts/`

| File | Size (bytes) | Observed SHA-256 | Matches Phase 19.9 |
|---|---|---|---|
| `Vazirmatn-Regular.ttf` | 122,752 | `B69FD4C680B8F3F225FEABCC655A2C585D97627B8F5F5C0F9985E894069F3A56` | Yes |
| `Vazirmatn-Bold.ttf` | 123,036 | `F635FDBEA28F265DE395BA83B4B1570DCF2F58D13C65469E61903B1C2D2AE723` | Yes |
| `OFL.txt` | 4,391 | `17E355067C8284F47743A1EE3B1EF7FF684FF0601EDA357F9353B10B3016AB31` | Yes |

## 2. Deterministic Font-Selection Policy
- Both `AbrEnergy/apps/calculator/pdf_service.py` (`get_font_family_candidates()`) and `AbrEnergy/apps/calculator/card_image.py` (`_resolve_card_font_path()`, `get_card_font_status()`) share the exact same candidate resolution order.
- Bundled `Vazirmatn-Regular.ttf` and `Vazirmatn-Bold.ttf` take priority over system fonts (such as Windows `Tahoma` or Linux `DejaVuSans`), requiring zero runtime downloads.
- `pdfmetrics.registerFontFamily()` binds both `Vazirmatn` (Regular) and `Vazirmatn-Bold` (Bold) so `<b>...</b>` tags resolve to the real Bold TTF.
