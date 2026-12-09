# Responsive Visual Report — Phase 22.3

## Desktop (`1440×900`)
- All 4 isometric views (`overview`, `closeup`, `rooftop`, `interior`) render cleanly inside the `aspect-[16/10] max-h-[620px]` container.
- Room labels (`اتاق نشیمن و کار`, `آشپزخانه و برودت`, `تاسیسات، سرمایش و تهویه`) sit cleanly outside the building perimeter without overlapping appliance silhouettes.
- Floating inspection card (`data-testid="isometric-appliance-tooltip"`) docks cleanly at the bottom corner without obscuring the main living/kitchen appliances.

## Mobile (`390×844`)
- Verified in `09-mobile-visualization.png` with zero horizontal overflow (`scrollWidth <= innerWidth + 1`).
- Header controls wrap cleanly; view switcher buttons collapse text labels to crisp icons (`hidden md:inline`) while preserving `aria-pressed` and `title`.
- Tooltip close button (`X`) now properly clears controlled `activeApplianceId` via `onSelectAppliance?.('')` so mobile users can dismiss the inspection card and view the full building unobstructed.
