# Phase 22 — Responsive & Accessibility Report

## Responsive Verification
Verified via Playwright (`e2e/phase-22-calculator-redesign.spec.ts`) across viewports:
- `1440×900` (Desktop): **PASS** (`scrollWidth <= innerWidth + 1`)
- `1024×768` (Small Desktop / Landscape Tablet): **PASS** (`scrollWidth <= innerWidth + 1`)
- `768×1024` (Tablet): **PASS** (`scrollWidth <= innerWidth + 1`)
- `390×844` (Mobile): **PASS** (`scrollWidth <= innerWidth + 1`)

## Localization & RTL/LTR
- `fa` (`dir="rtl"`): Verified on `/fa/calculator`, `/fa/calculator/results/[id]`, and `/fa/dashboard`.
- `en` (`dir="ltr"`): Verified zero leaked Persian characters (`[پچژگیک]`).
- `ar` (`dir="rtl"`): Verified zero leaked Persian-specific characters (`[پچژگی]`).

## Accessibility
- All buttons, selects, and inputs have accessible names / `aria-label` / `<Label htmlFor>`.
- Collapsible category accordions expose `aria-expanded`.
- Inline validation messages use `role="alert"`.
- `IsometricBuilding` SVG exposes `role="img"`, `<title>`, `<desc>`, and keyboard-accessible `[role="button"]` appliance groups.
