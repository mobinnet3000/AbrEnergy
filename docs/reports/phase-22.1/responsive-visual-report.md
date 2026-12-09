# Phase 22.1 — Responsive & Visual Report

## Desktop (1440×900)
- `IsometricBuilding` header displays title, subtitle, 4-mode View Switcher (`نمای کلی`, `نمای نزدیک`, `سقف و پنل‌ها`, `فضای داخلی`), Day/Night toggle, and active appliance count badge without wrapping overflow.
- Zero horizontal overflow (`scrollWidth <= innerWidth + 1`) verified across `fa`, `en` (LTR), and `ar` (RTL).

## Mobile (390×844)
- View Switcher collapses text labels (`hidden md:inline`) to compact icon pills so it fits cleanly on 390px viewports without crowding the header.
- Tap on any appliance opens the floating inspection card with a mobile dismiss (`×`) button (`sm:hidden`).
- Zero horizontal overflow verified in Playwright E2E (`05-fa-mobile-isometric.png`).

## Accessibility & Reduced Motion
- Keyboard `Enter`/`Space` activation supported on all isometric appliance `<g role="button">` elements.
- `prefers-reduced-motion: reduce` disables SVG `<animate>` conduit motion and `motion-safe:animate-pulse` animations.
- Screen-reader `sr-only` table reflects live appliance state.
