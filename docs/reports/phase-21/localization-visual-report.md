# Phase 21 — Localization, RTL/LTR & Responsive Visual Report

## 1. Locale JSON Audit (`abr-energy-frontend/locales/`)
- **Key Counts:** `fa.json`: `1519` | `en.json`: `1539` | `ar.json`: `1519`
- **Missing keys in `en.json` vs `fa.json`:** `0`
- **Missing keys in `ar.json` vs `fa.json`:** `0`
- **Extra keys in `en.json` not in `fa.json`:** `20` legacy/unused keys (`admin.back_to_gallery`, `admin.bio`, `admin.estimated_cost`, `auth.login_success`, `home.hero_title_suffix`, etc.) — non-breaking.
- **Hardcoded Persian/Arabic script in `en.json`:** `0` matches.
- **Persian-only characters (`پ چ ژ گ ک ی`) in `ar.json`:** `0` matches.
- **Arabic Zone Policy:** `psh_zones.py` and `psh-zones.ts` keep official zone names in Latin (`Ray`, `Flare`, `Taban`, `Khorshidi`) for `ar`.

## 2. Live Browser RTL/LTR & Multi-Viewport Responsive Audit (Playwright)

| Viewport | Width | Locale | `dir` | `scrollWidth <= innerWidth` | `<main>` & `<h1>` | Buttons Without Accessible Name | Status | Screenshot |
|---|---|---|---|---|---|---|---|---|
| Desktop | 1440px | `fa` | `rtl` | `1440 <= 1440` (no overflow) | Yes | `0` | **PASS** | [responsive-fa-1440.png](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-21/evidence/screenshots/responsive-fa-1440.png) |
| Desktop | 1440px | `en` | `ltr` | `1440 <= 1440` (no overflow) | Yes | `0` | **PASS** | [responsive-en-1440.png](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-21/evidence/screenshots/responsive-en-1440.png) |
| Tablet | 768px | `fa` | `rtl` | `768 <= 768` (no overflow) | Yes | `0` | **PASS** | [responsive-fa-768.png](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-21/evidence/screenshots/responsive-fa-768.png) |
| Tablet | 768px | `en` | `ltr` | `768 <= 768` (no overflow) | Yes | `0` | **PASS** | [responsive-en-768.png](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-21/evidence/screenshots/responsive-en-768.png) |
| Mobile | 390px | `fa` | `rtl` | `390 <= 390` (no overflow) | Yes | `0` | **PASS** | [responsive-fa-390.png](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-21/evidence/screenshots/responsive-fa-390.png) |
| Mobile | 390px | `en` | `ltr` | `390 <= 390` (no overflow) | Yes | `0` | **PASS** | [responsive-en-390.png](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-21/evidence/screenshots/responsive-en-390.png) |

## 3. Verdict
**PASS**
