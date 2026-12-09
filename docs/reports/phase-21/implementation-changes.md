# Phase 21 — Implementation Changes

Only **one** targeted defect fix and its regression test were made during Phase 21. **Zero** calculation formulas, PSH values, city mappings, security policies, or unapproved business logic were modified.

## Modified Files

| File | Reason | Regression Test | Business Logic Impact |
|---|---|---|---|
| [card_image.py](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/AbrEnergy/apps/calculator/card_image.py) | Fixed mixed-script RTL shaping/bidi on English (`lang="en"`) Energy Card PNGs when `display_name`, `city`, or `province` contains Persian/Arabic characters (previously rendered disconnected & reversed). | `test_english_energy_card_shapes_persian_fallback_text` | None — strictly Pillow text shaping for mixed-script rendering. |
| [test_phase18_energy_card_gamification.py](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/AbrEnergy/apps/calculator/tests/test_phase18_energy_card_gamification.py) | Added regression test verifying `_rtl(..., base_dir="L")` and `render_energy_card_png(..., lang="en")` with Persian fallback fields. | Verified in `pytest` (`13 passed in 1.94s`, full suite `653 passed`). | None — test-only addition. |
