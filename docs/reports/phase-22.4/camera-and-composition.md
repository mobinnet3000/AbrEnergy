# Phase 22.4 — Camera Views, Placement & Depth Composition

## 1. Four Art-Directed Camera Compositions (`VIEW_BOX_MAP`)
| View Mode | `viewBox` | Composition Purpose |
|---|---|---|
| `overview` | `0 0 1000 660` | Balanced full miniature diorama on its concrete plinth with clean studio margins and non-overlapping rooftop badge. |
| `closeup` | `185 170 570 365` | Tight architectural close-up framing the living room, wall-mounted AC, kitchen counter, and appliances; rooftop fades to `15%` opacity (`isRoofFaded`) so interior details remain unobstructed. |
| `rooftop` | `215 25 570 360` | Preserves the Phase 22.1 viewBox contract while positioning the rooftop title/pill at `y=34`/`y=52` cleanly above the `y=80` roof apex. |
| `interior` | `140 155 720 485` | Architectural cutaway view fading the rooftop to `15%` opacity to expose all four interior zones simultaneously. |

## 2. Deterministic Depth Ordering & Placement
- **Painter's Algorithm (`depthSortedAppliances`):** All placed appliances are flattened and sorted ascending by `posY` so foreground objects always occlude background objects naturally.
- **Rooftop Layering:** `#rooftop-solar` is rendered after `#rendered-appliances` so the roof slab physically occludes interior wall-mounted units in `overview` and `rooftop` views, while fading cleanly in `interior` and `closeup` views.
- **Contextual Anchoring:** Wall-mounted AC attaches to the north-west plaster wall (`[418, 216]`), while countertop appliances (`kettle`, `microwave`) rest on the kitchen counter ledge (`[636, 264]`, `[696, 296]`).
- **Overflow Safety:** Living room provides 6 spaced slots and steps overflow along `(overflowTier * 26, overflowTier * 15)` to prevent subtree pointer interception.
