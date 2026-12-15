"""
Shared Isometric Solar Building & Local QR Renderer for AbarEnergy (Phase 29).

Provides:
1. Vector ReportLab Drawing for the PDF report (infinite resolution, OS-independent).
2. High-res Pillow RGBA Image for the Energy Card PNG (2x supersampled).
3. Local QR Code Pillow Image using ReportLab's built-in QrCodeWidget (no external API).

Uses a single unified scene builder in the exact SVG coordinate space of
`IsometricBuilding.tsx` (`viewBox="0 0 1000 660"`, tight architectural bounds
`x: 132..886`, `y: 52..602`) so that both PDF and Energy Card PNG share the
exact same coordinate system, bounding box, aspect ratio, and layer ordering:
- Ground cast shadow & concrete plinth foundation
- Main building floor slab with Living Room (oak), Kitchen (stone + counter),
  and Climate / Utility terrace pads
- Living Room & Kitchen back walls with recessed windows, baseboards, caps,
  and interior partition doorway
- Depth-sorted isometric appliances inside their corresponding rooms
- Rooftop support post, slab, parapet, inverter, and 30°-tilted solar panels
  bucketed into 0, 2, 4, 8, or 12 visual panels
"""

import math
from typing import Any, Dict, List, Optional, Tuple

from PIL import Image, ImageDraw
from reportlab.graphics.barcode.qr import QrCodeWidget
from reportlab.graphics.shapes import Circle, Drawing, Line, Polygon, Rect
from reportlab.lib import colors

from apps.calculator.output_presenter import bucket_visual_panel_count

# Tight architectural bounding box inside IsometricBuilding.tsx's 1000x660 canvas.
# Covers ground shadow (152..872, 184..592), plinth (146..854, 164..586),
# walls (186..814, 61..338), utility pad (..572), and rooftop (300..700, 66..322).
VB_X = 132.0
VB_Y = 52.0
VB_W = 754.0
VB_H = 550.0

ZONE_SLOTS: Dict[str, List[Tuple[float, float]]] = {
    "rooftop": [(500, 150), (440, 185), (560, 185)],
    "living": [(285, 330), (374, 346), (246, 368), (338, 392), (318, 304), (406, 372)],
    "kitchen": [(648, 358), (602, 334), (710, 376), (655, 396)],
    "climate": [(442, 418), (558, 418), (500, 452)],
    "utility": [(458, 512), (542, 512)],
}

Point = Tuple[float, float]


def _infer_zone(app: Dict[str, Any]) -> str:
    zone = str(app.get("zone") or "").lower()
    if zone in ZONE_SLOTS:
        return zone
    icon = str(app.get("icon") or "").lower()
    name = str(app.get("name") or "").lower()
    combined = f"{icon} {name}"
    if any(k in combined for k in ("fridge", "refrigerator", "freezer", "kettle", "microwave", "یخچال", "فریزر", "ثلاجة")):
        return "kitchen"
    if any(k in combined for k in ("ac", "cooler", "fan", "کولر", "اسپیلت", "تهویه", "مكيف")):
        return "climate"
    if any(k in combined for k in ("pump", "wash", "پمپ", "لباسشویی", "مضخة")):
        return "utility"
    return "living"


def _infer_appliance_kind(app: Dict[str, Any], zone: str) -> str:
    icon = str(app.get("icon") or "").lower()
    name = str(app.get("name") or "").lower()
    combined = f"{icon} {name}"
    if any(k in combined for k in ("صندوقی", "chest freezer")):
        return "freezer"
    if any(k in combined for k in ("fridge", "refrigerator", "freezer", "یخچال", "فریزر")):
        return "fridge"
    if any(k in combined for k in ("kettle", "microwave", "کتری", "مایکرو")):
        return "countertop"
    if any(k in combined for k in ("computer", "laptop", "pc", "کامپیوتر", "لپ")):
        return "computer"
    if any(k in combined for k in ("tv", "television", "تلویزیون")):
        return "tv"
    if any(k in combined for k in ("ac", "split", "اسپیلت", "کولر گازی")):
        return "ac"
    if any(k in combined for k in ("cooler", "fan", "کولر", "پنکه")):
        return "cooler"
    if any(k in combined for k in ("pump", "پمپ")):
        return "pump"
    if any(k in combined for k in ("wash", "لباسشویی")):
        return "washer"
    if any(k in combined for k in ("light", "lamp", "چراغ", "روشنایی", "لامپ")):
        return "lamp"
    return zone


def _compute_rooftop_panels(real_panel_count: Any) -> List[Dict[str, Any]]:
    """Mirror computeRooftopPanelGeometries() from IsometricBuilding.tsx."""
    visual_count = bucket_visual_panel_count(real_panel_count)
    if visual_count <= 0:
        return []

    if visual_count == 2:
        cols, rows = 2, 1
    elif visual_count == 4:
        cols, rows = 2, 2
    elif visual_count == 8:
        cols, rows = 4, 2
    else:
        cols, rows = 4, 3

    s_start = 0.24 if cols == 2 else 0.16
    s_end = 0.80 if cols == 2 else 0.86
    t_start = 0.34 if rows == 1 else 0.20
    t_end = 0.68 if rows == 1 else 0.86

    s_span = (s_end - s_start) / cols
    t_span = (t_end - t_start) / rows
    pad_s = s_span * 0.12
    pad_t = t_span * 0.14

    def project(s: float, t: float) -> Point:
        return (500.0 + s * 192.0 - t * 192.0, 88.0 + s * 110.0 + t * 110.0)

    panels: List[Dict[str, Any]] = []
    for r in range(rows):
        for c in range(cols):
            if len(panels) >= visual_count:
                break
            s0 = s_start + c * s_span + pad_s
            s1 = s_start + (c + 1) * s_span - pad_s
            t0 = t_start + r * t_span + pad_t
            t1 = t_start + (r + 1) * t_span - pad_t

            bp0 = project(s0, t0)
            bp1 = project(s1, t0)
            bp2 = project(s1, t1)
            bp3 = project(s0, t1)

            depth_px = math.hypot(bp3[0] - bp0[0], bp3[1] - bp0[1])
            tilt_lift = max(8.0, min(16.0, depth_px * 0.577))
            front_clear = 2.5

            p0 = (bp0[0], bp0[1] - tilt_lift)
            p1 = (bp1[0], bp1[1] - tilt_lift)
            p2 = (bp2[0], bp2[1] - front_clear)
            p3 = (bp3[0], bp3[1] - front_clear)

            rim_p1 = (p1[0], p1[1] + 2.8)
            rim_p2 = (p2[0], p2[1] + 2.8)
            rim_p3 = (p3[0], p3[1] + 2.8)

            shine_end = (p0[0] + (p1[0] - p0[0]) * 0.55, p0[1] + (p1[1] - p0[1]) * 0.55)
            shine_bot = (p0[0] + (p3[0] - p0[0]) * 0.65, p0[1] + (p3[1] - p0[1]) * 0.65)

            rail_start = project(s0, (t0 + t1) / 2.0)
            rail_end = project(s1, (t0 + t1) / 2.0)

            panels.append({
                "poly": [p0, p1, p2, p3],
                "rim": [p3, p2, p1, rim_p1, rim_p2, rim_p3],
                "shine": [p0, shine_end, shine_bot],
                "shadow": [bp0, bp1, bp2, bp3],
                "strut_l": (bp0, p0),
                "strut_r": (bp1, p1),
                "rail": ((rail_start[0], rail_start[1] + 1.0), (rail_end[0], rail_end[1] + 1.0)),
            })
    return panels


def _place_appliances(appliances: List[Dict[str, Any]]) -> List[Tuple[float, float, str, str]]:
    """Mirror depthSortedAppliances placement from IsometricBuilding.tsx."""
    grouped: Dict[str, List[Dict[str, Any]]] = {k: [] for k in ZONE_SLOTS}
    for app in appliances or []:
        if not isinstance(app, dict):
            continue
        z = _infer_zone(app)
        grouped[z].append(app)

    placed: List[Tuple[float, float, str, str]] = []
    for zone, apps in grouped.items():
        if zone == "rooftop":
            continue  # Rooftop is reserved for solar panels & inverter
        slots = ZONE_SLOTS[zone]
        for idx, app in enumerate(apps):
            slot_idx = idx % len(slots)
            sx, sy = slots[slot_idx]
            overflow_tier = idx // len(slots)
            if overflow_tier > 1:
                break
            x = sx + overflow_tier * 26.0
            y = sy + overflow_tier * 15.0
            kind = _infer_appliance_kind(app, zone)
            if kind == "ac" and overflow_tier == 0:
                x, y = 382.0, 232.0
            elif zone == "kitchen" and kind == "countertop" and overflow_tier == 0:
                icon = str(app.get("icon") or "").lower()
                if "microwave" in icon:
                    x, y = 696.0, 296.0
                else:
                    x, y = 636.0, 264.0
            placed.append((x, y, zone, kind))
    placed.sort(key=lambda item: item[1])
    return placed


def _iso_box_commands(
    cx: float,
    cy: float,
    rx: float,
    ry: float,
    h: float,
    c_top: str,
    c_left: str,
    c_right: str,
    stroke: Optional[str] = None,
    sw: float = 0.6,
) -> List[Tuple[Any, ...]]:
    """Generate top, left, and right faces of an isometric box centered at (cx, cy) base."""
    top_y = cy - h
    top = [(cx, top_y - ry), (cx + rx, top_y), (cx, top_y + ry), (cx - rx, top_y)]
    left = [(cx - rx, top_y), (cx, top_y + ry), (cx, cy + ry), (cx - rx, cy)]
    right = [(cx, top_y + ry), (cx + rx, top_y), (cx + rx, cy), (cx, cy + ry)]
    return [
        ("poly", left, c_left, stroke, sw, 1.0),
        ("poly", right, c_right, stroke, sw, 1.0),
        ("poly", top, c_top, stroke or "#FFFFFF", sw, 1.0),
    ]


def _build_scene_primitives(
    appliances: List[Dict[str, Any]],
    real_panel_count: Any,
    dark_theme: bool = False,
) -> List[Tuple[Any, ...]]:
    """
    Build the complete architectural isometric scene as ordered primitives
    in IsometricBuilding.tsx's 1000x660 coordinate space.
    """
    cmds: List[Tuple[Any, ...]] = []

    def poly(pts: List[Point], fill: Optional[str], stroke: Optional[str] = None, sw: float = 0.8, opacity: float = 1.0):
        cmds.append(("poly", pts, fill, stroke, sw, opacity))

    def seg(p1: Point, p2: Point, stroke: str, sw: float = 1.0, opacity: float = 1.0):
        cmds.append(("line", p1, p2, stroke, sw, opacity))

    def circle(c: Point, r: float, fill: str, stroke: Optional[str] = None, sw: float = 0.5, opacity: float = 1.0):
        cmds.append(("circle", c, r, fill, stroke, sw, opacity))

    # 1. Ground Cast Shadow & Architectural Concrete Plinth
    poly([(512, 592), (872, 388), (512, 184), (152, 388)], "#0F172A", None, 0.0, 0.30 if dark_theme else 0.11)
    if dark_theme:
        poly([(500, 564), (854, 364), (500, 164), (146, 364)], "#0B3B2E", "#146C54", 1.1, 0.95)
        poly([(146, 364), (500, 564), (500, 586), (146, 386)], "#072A20", "#146C54", 0.7, 0.95)
        poly([(500, 564), (854, 364), (854, 386), (500, 586)], "#051F18", "#146C54", 0.7, 0.95)
    else:
        poly([(500, 564), (854, 364), (500, 164), (146, 364)], "#EBE7DF", "#C8C0B4", 1.1)
        poly([(146, 364), (500, 564), (500, 586), (146, 386)], "#D1CCC2", "#C8C0B4", 0.7)
        poly([(500, 564), (854, 364), (854, 386), (500, 586)], "#B8B2A6", "#C8C0B4", 0.7)
    seg((146, 364), (500, 564), "#FFFFFF", 0.9, 0.45)
    seg((500, 564), (854, 364), "#FFFFFF", 0.9, 0.45)

    # 2. Main Building Floor Slab
    if dark_theme:
        poly([(500, 520), (820, 340), (500, 160), (180, 340)], "#0E4A39", "#10B981", 1.0, 0.96)
        poly([(180, 340), (500, 520), (500, 536), (180, 356)], "#093629", "#10B981", 0.6)
        poly([(500, 520), (820, 340), (820, 356), (500, 536)], "#06261D", "#10B981", 0.6)
    else:
        poly([(500, 520), (820, 340), (500, 160), (180, 340)], "#F4F1EA", "#D4CEC3", 1.1)
        poly([(180, 340), (500, 520), (500, 536), (180, 356)], "#D5CFC4", None, 0.0)
        poly([(500, 520), (820, 340), (820, 356), (500, 536)], "#BEB7AA", None, 0.0)

    # 3. Living Room Floor (Warm Oak) & Rug
    poly(
        [(345, 254), (496, 338), (345, 422), (194, 338)],
        "#14533F" if dark_theme else "#EADBC8",
        "#34D399" if dark_theme else "#D6C0A3",
        0.9,
    )
    plank_col = "#1D6B52" if dark_theme else "#D3B998"
    for p1, p2 in [
        ((218, 325), (369, 409)),
        ((242, 312), (393, 396)),
        ((266, 298), (417, 382)),
        ((290, 285), (441, 369)),
        ((314, 271), (465, 355)),
        ((334, 260), (485, 344)),
    ]:
        seg(p1, p2, plank_col, 0.6, 0.65)
    poly(
        [(345, 302), (418, 342), (345, 382), (272, 342)],
        "#1E3A34" if dark_theme else "#E7E2D8",
        "#34D399" if dark_theme else "#CFC8BA",
        0.8,
        0.88,
    )

    # 4. Kitchen Floor (Porcelain Stone) & Counter Ledge
    poly(
        [(504, 338), (655, 254), (806, 338), (655, 422)],
        "#114539" if dark_theme else "#E6EAE5",
        "#34D399" if dark_theme else "#CFD4CE",
        0.9,
    )
    grout_col = "#1B5E4E" if dark_theme else "#CFD4CE"
    for p1, p2 in [
        ((542, 317), (693, 401)),
        ((580, 296), (731, 380)),
        ((618, 275), (769, 359)),
        ((542, 359), (693, 275)),
        ((580, 380), (731, 296)),
        ((618, 401), (769, 317)),
    ]:
        seg(p1, p2, grout_col, 0.6, 0.65)

    # Kitchen Architectural Counter
    poly([(605, 222), (765, 312), (738, 327), (578, 237)], "#E2E8F0" if dark_theme else "#FFFFFF", "#CBD5E1", 0.7)
    poly([(578, 237), (738, 327), (738, 354), (578, 264)], "#334155" if dark_theme else "#DFDCD4", "#94A3B8", 0.6)
    poly([(738, 327), (765, 312), (765, 339), (738, 354)], "#1E293B" if dark_theme else "#C8C3B9", None, 0.0)

    # 5. Climate & Utility Terrace Pads
    poly(
        [(500, 362), (608, 423), (500, 484), (392, 423)],
        "#153F35" if dark_theme else "#EAEFE9",
        "#34D399" if dark_theme else "#CEDAD0",
        0.9,
    )
    poly(
        [(500, 468), (594, 520), (500, 572), (406, 520)],
        "#1B3242" if dark_theme else "#E5E8EB",
        "#64748B" if dark_theme else "#C8CED6",
        0.9,
    )

    # 6. Wall-to-Floor Ambient Occlusion
    poly([(194, 338), (500, 166), (508, 171), (202, 343)], "#0F172A", None, 0.0, 0.12)
    poly([(500, 166), (806, 338), (798, 343), (492, 171)], "#0F172A", None, 0.0, 0.14)

    # 7. Living Room Back Wall (North-West) & Window
    poly([(194, 338), (500, 166), (500, 66), (194, 238)], "#175443" if dark_theme else "#EFECE6", "#10B981" if dark_theme else "#D5D0C6", 0.9)
    poly([(194, 338), (500, 166), (500, 158), (194, 330)], "#236954" if dark_theme else "#FFFFFF", "#D5D0C6", 0.5)
    poly([(186, 233), (492, 61), (500, 66), (194, 238)], "#34D399" if dark_theme else "#FFFFFF", "#D5D0C6", 0.7)
    poly([(186, 233), (194, 238), (194, 338), (186, 333)], "#0E3B2E" if dark_theme else "#DCD7CD", None, 0.0)
    # Living Window
    poly([(250, 228), (348, 173), (348, 236), (250, 291)], "#0F172A" if dark_theme else "#D7D2C8", None, 0.0)
    poly([(254, 231), (344, 180), (344, 233), (254, 284)], "#38BDF8" if dark_theme else "#BAE6FD", "#64748B", 1.2, 0.85)
    poly([(250, 287), (348, 232), (353, 235), (255, 290)], "#CBD5E1" if dark_theme else "#FFFFFF", None, 0.0)
    seg((299, 205.5), (299, 258.5), "#64748B", 1.1)
    poly([(262, 232), (284, 220), (272, 268), (258, 276)], "#FFFFFF", None, 0.0, 0.25)

    # 8. Kitchen Back Wall (North-East) & Window
    poly([(500, 166), (806, 338), (806, 238), (500, 66)], "#114034" if dark_theme else "#E3DFD7", "#10B981" if dark_theme else "#C9C4BA", 0.9)
    poly([(500, 166), (806, 338), (806, 330), (500, 158)], "#1D5949" if dark_theme else "#F3F1EC", None, 0.0)
    poly([(500, 66), (508, 61), (814, 233), (806, 238)], "#34D399" if dark_theme else "#FFFFFF", "#D5D0C6", 0.7)
    poly([(806, 238), (814, 233), (814, 333), (806, 338)], "#0B2E24" if dark_theme else "#C5BFB4", None, 0.0)
    # Kitchen Window
    poly([(652, 173), (750, 228), (750, 291), (652, 236)], "#0B1220" if dark_theme else "#C5C0B5", None, 0.0)
    poly([(656, 180), (746, 231), (746, 284), (656, 233)], "#38BDF8" if dark_theme else "#BAE6FD", "#64748B", 1.2, 0.85)
    seg((701, 205.5), (701, 258.5), "#64748B", 1.1)
    poly([(664, 190), (686, 202), (674, 242), (660, 234)], "#FFFFFF", None, 0.0, 0.20)

    # 9. Interior Architectural Partition Wall & Corner Column
    poly(
        [(497, 166), (497, 338), (492, 335), (492, 282), (478, 274), (478, 327), (472, 324), (472, 222)],
        "#1E3D35" if dark_theme else "#ECE9E2",
        "#34D399" if dark_theme else "#D0CAC0",
        0.7,
        0.92,
    )
    poly(
        [(495, 166), (505, 166), (505, 338), (495, 338)],
        "#295247" if dark_theme else "#E2DED5",
        "#34D399" if dark_theme else "#C8C2B7",
        0.7,
    )

    # 10. Depth-Sorted Appliances Inside Rooms
    zone_colors = {
        "living": ("#34D399" if dark_theme else "#10B981", "#059669" if dark_theme else "#047857", "#047857" if dark_theme else "#065F46"),
        "kitchen": ("#38BDF8", "#0284C7", "#0369A1"),
        "climate": ("#FBBF24" if dark_theme else "#F59E0B", "#D97706", "#B45309"),
        "utility": ("#94A3B8" if dark_theme else "#64748B", "#64748B" if dark_theme else "#475569", "#475569" if dark_theme else "#334155"),
    }
    for ax, ay, zone, kind in _place_appliances(appliances):
        c_top, c_left, c_right = zone_colors.get(zone, zone_colors["living"])
        # Contact shadow
        poly([(ax, ay - 7), (ax + 18, ay + 3), (ax, ay + 13), (ax - 18, ay + 3)], "#0F172A", None, 0.0, 0.16)
        if kind == "fridge":
            # Tall double-door refrigerator
            cmds.extend(_iso_box_commands(ax, ay + 2, 13, 7, 36, "#F8FAFC", "#E2E8F0", "#CBD5E1", "#64748B", 0.6))
            seg((ax - 13, ay - 20), (ax, ay - 13), "#64748B", 0.8)
            seg((ax, ay - 13), (ax + 13, ay - 20), "#64748B", 0.8)
            seg((ax - 3, ay - 25), (ax - 3, ay - 21), "#475569", 1.1)
            seg((ax - 3, ay - 12), (ax - 3, ay - 4), "#475569", 1.1)
        elif kind == "freezer":
            # Wide horizontal chest freezer
            cmds.extend(_iso_box_commands(ax, ay + 3, 18, 10, 18, "#FFFFFF", "#E2E8F0", "#CBD5E1", "#64748B", 0.6))
            seg((ax - 18, ay - 12), (ax, ay - 2), "#94A3B8", 0.7)
            seg((ax, ay - 2), (ax + 18, ay - 12), "#94A3B8", 0.7)
            seg((ax - 10, ay - 7), (ax - 5, ay - 4.5), "#0284C7", 1.2)
        elif kind == "tv":
            # Wooden TV media console + wide flatscreen display
            cmds.extend(_iso_box_commands(ax, ay + 4, 20, 10, 7, "#D97706", "#B45309", "#92400E", "#78350F", 0.5))
            # TV stand neck
            seg((ax, ay - 3), (ax, ay - 10), "#334155", 2.0)
            # Flatscreen angled along isometric axis
            poly([(ax - 18, ay - 31), (ax + 18, ay - 12), (ax + 18, ay + 5), (ax - 18, ay - 14)], "#1E293B", "#475569", 0.8)
            poly([(ax - 16, ay - 28), (ax + 16, ay - 11), (ax + 16, ay + 2), (ax - 16, ay - 15)], "#0F172A", "#38BDF8", 0.6)
            poly([(ax - 12, ay - 24), (ax - 2, ay - 19), (ax - 6, ay - 10), (ax - 14, ay - 15)], "#38BDF8", None, 0.0, 0.25)
        elif kind == "lamp":
            # Modern standing floor lamp with warm glowing shade
            poly([(ax, ay - 4), (ax + 9, ay + 1), (ax, ay + 6), (ax - 9, ay + 1)], "#475569", "#1E293B", 0.6)
            seg((ax, ay + 1), (ax, ay - 30), "#475569", 1.6)
            # Warm light glow halo
            circle((ax, ay - 34), 11.0, "#FDE68A", None, 0.0, 0.28)
            # Lamp shade (tapered isometric frustum)
            poly([(ax - 9, ay - 28), (ax + 9, ay - 28), (ax + 6, ay - 40), (ax - 6, ay - 40)], "#FBBF24", "#D97706", 0.7)
            poly([(ax - 6, ay - 40), (ax + 6, ay - 40), (ax, ay - 43)], "#FEF3C7", "#D97706", 0.5)
        elif kind == "pump":
            # Blue centrifugal water pump with motor & pipes
            cmds.extend(_iso_box_commands(ax, ay + 3, 14, 7, 4, "#334155", "#1E293B", "#0F172A", None, 0.4))
            cmds.extend(_iso_box_commands(ax - 2, ay - 1, 10, 6, 11, "#0284C7", "#0369A1", "#075985", "#38BDF8", 0.5))
            cmds.extend(_iso_box_commands(ax + 7, ay + 1, 6, 5, 13, "#38BDF8", "#0284C7", "#0369A1", "#FFFFFF", 0.5))
            # Inlet / outlet pipes
            seg((ax + 7, ay - 12), (ax + 7, ay - 22), "#94A3B8", 2.2)
            seg((ax + 12, ay - 5), (ax + 20, ay - 1), "#94A3B8", 2.0)
        elif kind == "ac":
            # Wall-mounted split AC unit
            cmds.extend(_iso_box_commands(ax, ay + 2, 16, 8, 10, "#FFFFFF", "#E2E8F0", "#CBD5E1", "#64748B", 0.6))
            seg((ax - 12, ay - 1), (ax - 1, ay + 5), "#0284C7", 1.1)
            circle((ax + 8, ay - 3), 1.6, "#10B981", None, 0.0)
        elif kind == "computer":
            # Desk + monitor
            cmds.extend(_iso_box_commands(ax, ay + 3, 16, 9, 11, "#D6C0A3", "#B89B78", "#9C7E5C", "#785D3D", 0.5))
            poly([(ax - 9, ay - 22), (ax + 9, ay - 12), (ax + 9, ay - 2), (ax - 9, ay - 12)], "#0F172A", "#38BDF8", 0.7)
        elif kind == "countertop":
            cmds.extend(_iso_box_commands(ax, ay + 2, 9, 5, 11, c_top, c_left, c_right, "#FFFFFF", 0.5))
        elif kind == "washer":
            cmds.extend(_iso_box_commands(ax, ay + 3, 13, 7, 18, "#F8FAFC", "#E2E8F0", "#CBD5E1", "#64748B", 0.5))
            circle((ax - 6, ay - 5), 4.5, "#38BDF8", "#475569", 0.8)
        elif kind == "cooler":
            cmds.extend(_iso_box_commands(ax, ay + 3, 15, 8, 19, "#FDE68A", "#F59E0B", "#D97706", "#B45309", 0.5))
            seg((ax - 11, ay - 9), (ax - 3, ay - 5), "#78350F", 0.7)
            seg((ax - 11, ay - 5), (ax - 3, ay - 1), "#78350F", 0.7)
        else:
            cmds.extend(_iso_box_commands(ax, ay + 2, 12, 7, 14, c_top, c_left, c_right, "#FFFFFF", 0.5))

    # 11. Rooftop Support Pillars, Slab & Parapet
    pillar_col = "#475569" if dark_theme else "#94A3B8"
    seg((300, 207), (300, 336), pillar_col, 1.8, 0.75)
    seg((700, 207), (700, 336), pillar_col, 1.8, 0.75)
    seg((500, 66), (500, 80), pillar_col, 2.6, 1.0)
    poly(
        [(500, 80), (700, 195), (500, 310), (300, 195)],
        "#E2E8F0" if dark_theme else "#F8FAFC",
        "#94A3B8" if dark_theme else "#AEB8B4",
        1.1,
    )
    poly(
        [(500, 90), (684, 195), (500, 300), (316, 195)],
        "#CBD5E1" if dark_theme else "#CFD6D3",
        "#94A3B8" if dark_theme else "#B8C2BE",
        0.8,
        0.75,
    )
    poly([(300, 195), (500, 310), (500, 322), (300, 207)], "#94A3B8" if dark_theme else "#B7C1BD", None, 0.0)
    poly([(500, 310), (700, 195), (700, 207), (500, 322)], "#64748B" if dark_theme else "#9BA6A1", None, 0.0)
    seg((300, 195), (500, 310), "#FFFFFF", 0.7, 0.55)
    seg((500, 310), (700, 195), "#FFFFFF", 0.7, 0.55)

    # 12. Rooftop Inverter
    poly([(488, 108), (500, 101), (512, 108), (500, 115)], "#10B981", "#059669", 0.6)
    poly([(488, 108), (500, 115), (500, 136), (488, 129)], "#065F46", "#047857", 0.6)
    poly([(500, 115), (512, 108), (512, 129), (500, 136)], "#047857", "#064E3B", 0.6)
    circle((494, 118), 2.2, "#34D399", None, 0.0)

    # 13. Rooftop Solar Panels (0, 2, 4, 8, or 12 at ~30° apparent tilt)
    for panel in _compute_rooftop_panels(real_panel_count):
        poly(panel["shadow"], "#0F172A", None, 0.0, 0.18)
        seg(panel["rail"][0], panel["rail"][1], "#0F172A", 2.4, 0.35)
        seg(panel["strut_l"][0], panel["strut_l"][1], "#64748B", 1.6, 1.0)
        seg(panel["strut_r"][0], panel["strut_r"][1], "#64748B", 1.6, 1.0)
        poly(panel["rim"], "#64748B", "#475569", 0.5)
        poly(panel["poly"], "#0F2942", "#CBD5E1", 0.9)
        p0, p1, p2, p3 = panel["poly"]
        mid_top = ((p0[0] + p1[0]) / 2.0, (p0[1] + p1[1]) / 2.0)
        mid_bot = ((p3[0] + p2[0]) / 2.0, (p3[1] + p2[1]) / 2.0)
        seg(mid_top, mid_bot, "#38BDF8", 0.6, 0.45)
        poly(panel["shine"], "#FFFFFF", None, 0.0, 0.22)

    return cmds


def _hex(h: str) -> colors.Color:
    return colors.HexColor(h)


def build_isometric_reportlab_drawing(
    appliances: List[Dict[str, Any]],
    real_panel_count: Any,
    width: float = 470.0,
    height: float = 275.0,
) -> Drawing:
    """
    Build a crisp vector ReportLab Drawing of the AbarEnergy isometric building,
    selected appliances, and 30°-tilted rooftop solar panels (0/2/4/8/12 buckets).
    """
    d = Drawing(width, height)
    pad = 8.0
    avail_w = max(10.0, width - 2 * pad)
    avail_h = max(10.0, height - 2 * pad)
    scale = min(avail_w / VB_W, avail_h / VB_H)
    off_x = pad + (avail_w - VB_W * scale) / 2.0
    off_y = pad + (avail_h - VB_H * scale) / 2.0

    def tx(x: float, y: float) -> Point:
        # ReportLab Drawing y=0 is bottom; SVG y=0 is top
        sx = off_x + (x - VB_X) * scale
        sy = height - (off_y + (y - VB_Y) * scale)
        return (sx, sy)

    # Subtle architectural background card
    d.add(Rect(0, 0, width, height, rx=8, ry=8, fillColor=_hex("#F8FAFC"), strokeColor=_hex("#E2E8F0"), strokeWidth=0.8))

    for cmd in _build_scene_primitives(appliances, real_panel_count, dark_theme=False):
        kind = cmd[0]
        if kind == "poly":
            _, pts, fill, stroke, sw, opacity = cmd
            flat: List[float] = []
            for x, y in pts:
                px, py = tx(x, y)
                flat.extend([px, py])
            fc = colors.Color(*_hex(fill).rgb(), alpha=opacity) if fill else None
            sc = _hex(stroke) if stroke else None
            d.add(Polygon(flat, fillColor=fc, strokeColor=sc, strokeWidth=sw if sc else 0))
        elif kind == "line":
            _, p1, p2, stroke, sw, opacity = cmd
            x1, y1 = tx(*p1)
            x2, y2 = tx(*p2)
            sc = colors.Color(*_hex(stroke).rgb(), alpha=opacity)
            d.add(Line(x1, y1, x2, y2, strokeColor=sc, strokeWidth=max(0.4, sw * scale)))
        elif kind == "circle":
            _, c, r, fill, stroke, sw, opacity = cmd
            cx, cy = tx(*c)
            fc = colors.Color(*_hex(fill).rgb(), alpha=opacity) if fill else None
            sc = _hex(stroke) if stroke else None
            d.add(Circle(cx, cy, max(0.8, r * scale), fillColor=fc, strokeColor=sc, strokeWidth=sw if sc else 0))

    return d


def render_isometric_png_image(
    appliances: List[Dict[str, Any]],
    real_panel_count: Any,
    width: int = 560,
    height: int = 340,
) -> Image.Image:
    """
    Render the exact same isometric solar building scene onto a 2x-supersampled
    RGBA Pillow Image for inclusion in the Energy Card PNG.
    """
    ss = 2
    w, h = width * ss, height * ss
    img = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img, "RGBA")

    pad = 8.0 * ss
    avail_w = max(10.0, w - 2 * pad)
    avail_h = max(10.0, h - 2 * pad)
    scale = min(avail_w / VB_W, avail_h / VB_H)
    off_x = pad + (avail_w - VB_W * scale) / 2.0
    off_y = pad + (avail_h - VB_H * scale) / 2.0

    def tx(pt: Point) -> Point:
        return (off_x + (pt[0] - VB_X) * scale, off_y + (pt[1] - VB_Y) * scale)

    def _rgba(hex_col: str, opacity: float = 1.0) -> Tuple[int, int, int, int]:
        c = hex_col.lstrip("#")
        alpha = max(0, min(255, int(round(opacity * 255))))
        return (int(c[0:2], 16), int(c[2:4], 16), int(c[4:6], 16), alpha)

    for cmd in _build_scene_primitives(appliances, real_panel_count, dark_theme=True):
        kind = cmd[0]
        if kind == "poly":
            _, pts, fill, stroke, _sw, opacity = cmd
            tpts = [tx(p) for p in pts]
            draw.polygon(
                tpts,
                fill=_rgba(fill, opacity) if fill else None,
                outline=_rgba(stroke, opacity) if stroke else None,
            )
        elif kind == "line":
            _, p1, p2, stroke, sw, opacity = cmd
            draw.line([tx(p1), tx(p2)], fill=_rgba(stroke, opacity), width=max(1, int(round(sw * scale))))
        elif kind == "circle":
            _, c, r, fill, stroke, sw, opacity = cmd
            cx, cy = tx(c)
            rr = max(1.5, r * scale)
            draw.ellipse(
                [cx - rr, cy - rr, cx + rr, cy + rr],
                fill=_rgba(fill, opacity) if fill else None,
                outline=_rgba(stroke, opacity) if stroke else None,
                width=max(1, int(round(sw * scale))) if stroke else 0,
            )

    return img.resize((width, height), Image.Resampling.LANCZOS)


def build_qr_pillow_image(url: str, size: int = 160, quiet_modules: int = 3) -> Image.Image:
    """
    Generate a crisp, scannable local QR Code Pillow image from `url`
    using ReportLab's built-in QrCodeWidget (zero external services).
    """
    widget = QrCodeWidget(url)
    qr = getattr(widget, "qr", None)
    if qr is not None:
        if getattr(qr, "modules", None) is None:
            qr.make()
        matrix = qr.modules or []
    else:
        matrix = []
    if not matrix:
        return Image.new("RGB", (size, size), (255, 255, 255))

    n = len(matrix)
    total_modules = n + quiet_modules * 2
    img = Image.new("RGB", (size, size), (255, 255, 255))
    draw = ImageDraw.Draw(img)

    cell = size / total_modules
    for r_idx, row in enumerate(matrix):
        for c_idx, val in enumerate(row):
            if val:
                x0 = int(round((c_idx + quiet_modules) * cell))
                y0 = int(round((r_idx + quiet_modules) * cell))
                x1 = int(round((c_idx + quiet_modules + 1) * cell))
                y1 = int(round((r_idx + quiet_modules + 1) * cell))
                draw.rectangle([x0, y0, max(x0 + 1, x1), max(y0 + 1, y1)], fill=(6, 46, 36))
    return img
