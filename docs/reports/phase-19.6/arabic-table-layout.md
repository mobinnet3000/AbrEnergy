# Phase 19.6 — Arabic PDF Table Layout Remediation

## 1. Column Width Measurement Findings
In `app_table` (total width = `523pt`, matching A4 `595.27pt` minus `36pt` left/right margins):
- Previous RTL `col_widths`: `[105, 80, 45, 65, 190, 38]` (`col_idx = 38pt`, inner width after `12pt` default padding = `26pt`).
- `ar` `total_badge` (`المجموع`) measured `29.5pt` at `Tahoma 8.5pt` (`> 26pt`), causing 2-line wrapping.
- `fa` `total_badge` (`جمع`) measured `15.7pt`; `en` `total_badge` (`Total`) measured `18.8pt`.

## 2. Applied Layout Correction
- Updated `app_table` column widths while preserving the exact `523pt` total table width:
  - RTL (`fa`, `ar`): `[105, 80, 45, 65, 178, 50]` (sum = `523pt`)
  - LTR (`en`): `[50, 178, 65, 45, 80, 105]` (sum = `523pt`)
- `col_idx` inner width is now `50 - 12 = 38pt`, giving `المجموع` (`29.5pt`) ample single-line clearance without shrinking body/table font sizes.
- `col_name` remains `178pt` (`166pt` inner width) with RTL-aware wrapping for long appliance names.
- Header `style_title` adjusted from `15pt` (`leading=20`) to `14pt` (`leading=19`) so the 67-character Persian header title fits cleanly on 1 line (`~490pt < 507pt`) without wrapping `ابر` onto a second line.

## 3. Verification
- `test_total_badge_fits_single_line_in_widened_column` passed for `ar`, `fa`, and `en` (`len(p.blPara.lines) == 1`).
- Visual inspection of `sample-report-ar.pdf` confirmed `المجموع` renders on a single centered line with no clipping, overlap, or extra page breaks (`/Count 1`).
