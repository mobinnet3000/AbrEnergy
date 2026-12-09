# Phase 22.4 — Responsive Visual Quality Report

## 1. Breakpoint Verification
- **1440px Desktop & 1024px Laptop:** Full header controls with icon + text view switcher (`نمای کلی`, `نمای نزدیک`, `سقف و پنل‌ها`, `فضای داخلی`), floating glass inspection card (`sm:absolute sm:bottom-3 sm:end-3 sm:w-80`), and visible architectural zone labels.
- **768px Tablet:** Compact wrapped header controls, balanced `aspect-[16/10]` diorama canvas, no horizontal overflow.
- **390px & 360px Mobile:**
  - Icon-only compact view switcher (`hidden md:inline` labels) prevents toolbar crowding.
  - Micro zone labels (`hidden sm:block`) are hidden below `640px` so they never degrade into unreadable 4px blurs.
  - **Docked Inspection Card:** Below `640px`, `isometric-appliance-tooltip` docks cleanly *below* the SVG canvas (`border-t` outside `overflow-hidden`) rather than covering the diorama, and provides a reliable `×` close button (`aria-label={t('common.close')}`).
  - **Horizontal Overflow Check:** Verified `scrollWidth <= innerWidth + 1` at `390×844` in Playwright (`10-mobile-overview.png`, `11-mobile-appliance-selection.png`).
