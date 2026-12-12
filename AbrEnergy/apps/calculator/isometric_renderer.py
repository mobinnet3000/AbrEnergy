"""
Shared Isometric Solar Building & Local QR Renderer for AbarEnergy (Phase 28).

Provides:
1. Vector ReportLab Drawing for the PDF report (infinite resolution, OS-independent).
2. High-res Pillow RGBA Image for the Energy Card PNG (2x supersampled).
3. Local QR Code Pillow Image using ReportLab's built-in QrCodeWidget (no external API).

Matches the exact visual model of `IsometricBuilding.tsx`:
- Isometric architectural building with living, kitchen, climate, utility, and rooftop zones.
- Selected appliances placed inside their corresponding architectural rooms.
- Rooftop solar panels bucketed into 2, 4, 8, or 12 panels (or 0 if <= 0) at ~30-degree apparent tilt.
"""

import math
from typing import Any, Dict, List, Optional, Tuple

from PIL import Image, ImageDraw
from reportlab.graphics.barcode.qr import QrCodeWidget
from reportlab.graphics.shapes import Circle, Drawing, Line, Polygon, Rect, String as RLString
from reportlab.lib import colors

from apps.calculator.output_presenter import bucket_visual_panel_count

# SVG coordinate space of IsometricBuilding.tsx: viewBox="0 0 1000 660"
# We crop tightly around the building (x: 190..810, y: 60..570 -> 620x510) for crisp framing.
VB_X = 190.0
VB_Y = 60.0
VB_W = 620.0
VB_H = 510.0

ZONE_SLOTS: Dict[str, List[Tuple[float, float]]] = {
    "rooftop": [(500, 150), (440, 185), (560, 185)],
    "living": [(285, 330), (374, 346), (246, 368), (338, 392), (318, 304), (406, 372)],
    "kitchen": [(692, 326), (615, 360), (730, 368), (655, 396)],
    "climate": [(442, 418), (558, 418), (500, 452)],
    "utility": [(458, 512), (542, 512)],
}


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

    def project(s: float, t: float) -> Tuple[float, float]:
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


def _place_appliances(appliances: List[Dict[str, Any]]) -> List[Tuple[float, float, str]]:
    grouped: Dict[str, List[Dict[str, Any]]] = {k: [] for k in ZONE_SLOTS}
    for app in appliances or []:
        if not isinstance(app, dict):
            continue
        z = _infer_zone(app)
        grouped[z].append(app)

    placed: List[Tuple[float, float, str]] = []
    for zone, apps in grouped.items():
        if zone == "rooftop":
            continue  # Rooftop is reserved for solar panels & inverter
        slots = ZONE_SLOTS[zone]
        for idx, _app in enumerate(apps[: len(slots)]):
            x, y = slots[idx]
            placed.append((x, y, zone))
    placed.sort(key=lambda item: item[1])
    return placed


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
    selected appliances, and 30°-tilted rooftop solar panels (2/4/8/12 buckets).
    """
    d = Drawing(width, height)
    scale = min(width / VB_W, height / VB_H)
    off_x = (width - VB_W * scale) / 2.0
    off_y = (height - VB_H * scale) / 2.0

    def tx(x: float, y: float) -> Tuple[float, float]:
        # ReportLab Drawing y=0 is bottom; SVG y=0 is top
        sx = off_x + (x - VB_X) * scale
        sy = height - (off_y + (y - VB_Y) * scale)
        return (sx, sy)

    def poly(pts: List[Tuple[float, float]], fill: str, stroke: Optional[str] = None, sw: float = 0.8, opacity: float = 1.0):
        flat: List[float] = []
        for x, y in pts:
            px, py = tx(x, y)
            flat.extend([px, py])
        fc = colors.Color(*_hex(fill).rgb(), alpha=opacity) if fill else None
        sc = _hex(stroke) if stroke else None
        d.add(Polygon(flat, fillColor=fc, strokeColor=sc, strokeWidth=sw if sc else 0))

    def seg(p1: Tuple[float, float], p2: Tuple[float, float], stroke: str, sw: float = 1.0, opacity: float = 1.0):
        x1, y1 = tx(*p1)
        x2, y2 = tx(*p2)
        sc = colors.Color(*_hex(stroke).rgb(), alpha=opacity)
        d.add(Line(x1, y1, x2, y2, strokeColor=sc, strokeWidth=sw))

    # Subtle architectural background card
    d.add(Rect(0, 0, width, height, rx=8, ry=8, fillColor=_hex("#F8FAFC"), strokeColor=_hex("#E2E8F0"), strokeWidth=0.8))

    # 1. Ground plinth shadow & base platform
    poly([(500, 292), (792, 460), (500, 566), (208, 460)], "#E2E8F0", "#CBD5E1", 0.8)
    poly([(500, 282), (776, 444), (500, 550), (224, 444)], "#F1F5F9", "#CBD5E1", 0.9)

    # 2. Lower building floor slab & interior walls
    # Left outer wall (living/utility)
    poly([(224, 280), (500, 440), (500, 540), (224, 380)], "#D8E2DC", "#94A3B8", 0.9)
    # Right outer wall (kitchen/climate)
    poly([(500, 440), (776, 280), (776, 380), (500, 540)], "#CBD5E1", "#94A3B8", 0.9)
    # Interior floor plane
    poly([(500, 200), (776, 355), (500, 510), (224, 355)], "#ECFDF5", "#A7F3D0", 0.8)
    # Interior room divider lines
    seg((362, 278), (638, 432), "#94A3B8", 0.8, 0.6)
    seg((638, 278), (362, 432), "#94A3B8", 0.8, 0.6)

    # Back walls
    poly([(224, 280), (500, 120), (500, 200), (224, 360)], "#E2E8F0", "#CBD5E1", 0.7, 0.85)
    poly([(500, 120), (776, 280), (776, 360), (500, 200)], "#CBD5E1", "#94A3B8", 0.7, 0.85)

    # 3. Placed appliances inside rooms (3D isometric equipment blocks)
    zone_colors = {
        "living": ("#10B981", "#047857", "#065F46"),
        "kitchen": ("#38BDF8", "#0284C7", "#0369A1"),
        "climate": ("#F59E0B", "#D97706", "#B45309"),
        "utility": ("#64748B", "#475569", "#334155"),
    }
    for ax, ay, zone in _place_appliances(appliances):
        c_top, c_left, c_right = zone_colors.get(zone, zone_colors["living"])
        # Small isometric equipment cube
        poly([(ax, ay - 16), (ax + 12, ay - 9), (ax, ay - 2), (ax - 12, ay - 9)], c_top, "#FFFFFF", 0.5)
        poly([(ax - 12, ay - 9), (ax, ay - 2), (ax, ay + 10), (ax - 12, ay + 3)], c_left, None)
        poly([(ax, ay - 2), (ax + 12, ay - 9), (ax + 12, ay + 3), (ax, ay + 10)], c_right, None)

    # 4. Rooftop Slab & Parapet
    poly([(500, 80), (700, 195), (500, 310), (300, 195)], "#F8FAFC", "#AEB8B4", 1.0)
    poly([(500, 90), (684, 195), (500, 300), (316, 195)], "#CFD6D3", "#B8C2BE", 0.8, 0.75)
    poly([(300, 195), (500, 310), (500, 322), (300, 207)], "#B7C1BD", None)
    poly([(500, 310), (700, 195), (700, 207), (500, 322)], "#9BA6A1", None)

    # Rooftop Inverter
    poly([(488, 108), (500, 101), (512, 108), (500, 115)], "#10B981", "#059669", 0.6)
    poly([(488, 108), (500, 115), (500, 136), (488, 129)], "#065F46", "#047857", 0.6)
    poly([(500, 115), (512, 108), (512, 129), (500, 136)], "#047857", "#064E3B", 0.6)

    # 5. Rooftop Solar Panels (2, 4, 8, or 12 at ~30-degree apparent tilt)
    for panel in _compute_rooftop_panels(real_panel_count):
        poly(panel["shadow"], "#0F172A", None, 0, 0.18)
        seg(panel["rail"][0], panel["rail"][1], "#0F172A", 1.8 * scale, 0.35)
        seg(panel["strut_l"][0], panel["strut_l"][1], "#64748B", 1.4 * scale, 1.0)
        seg(panel["strut_r"][0], panel["strut_r"][1], "#64748B", 1.4 * scale, 1.0)
        poly(panel["rim"], "#64748B", "#475569", 0.5)
        poly(panel["poly"], "#0F2942", "#CBD5E1", 0.9)
        # Cell grid accent line
        p0, p1, p2, p3 = panel["poly"]
        mid_top = ((p0[0] + p1[0]) / 2.0, (p0[1] + p1[1]) / 2.0)
        mid_bot = ((p3[0] + p2[0]) / 2.0, (p3[1] + p2[1]) / 2.0)
        seg(mid_top, mid_bot, "#38BDF8", 0.5 * scale, 0.45)
        poly(panel["shine"], "#FFFFFF", None, 0, 0.22)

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

    scale = min(w / VB_W, h / VB_H)
    off_x = (w - VB_W * scale) / 2.0
    off_y = (h - VB_H * scale) / 2.0

    def tx(pt: Tuple[float, float]) -> Tuple[float, float]:
        return (off_x + (pt[0] - VB_X) * scale, off_y + (pt[1] - VB_Y) * scale)

    def _rgba(hex_col: str, alpha: int = 255) -> Tuple[int, int, int, int]:
        c = hex_col.lstrip("#")
        return (int(c[0:2], 16), int(c[2:4], 16), int(c[4:6], 16), alpha)

    def poly(pts: List[Tuple[float, float]], fill: str, stroke: Optional[str] = None, alpha: int = 255):
        tpts = [tx(p) for p in pts]
        draw.polygon(tpts, fill=_rgba(fill, alpha), outline=_rgba(stroke, alpha) if stroke else None)

    def seg(p1: Tuple[float, float], p2: Tuple[float, float], stroke: str, sw: int = 2, alpha: int = 255):
        draw.line([tx(p1), tx(p2)], fill=_rgba(stroke, alpha), width=max(1, int(sw * scale)))

    # Base plinth
    poly([(500, 282), (776, 444), (500, 550), (224, 444)], "#0A3E30", "#146C54", 220)
    # Walls
    poly([(224, 280), (500, 440), (500, 540), (224, 380)], "#0D4E3D", "#10B981", 235)
    poly([(500, 440), (776, 280), (776, 380), (500, 540)], "#083A2D", "#10B981", 235)
    # Interior floor
    poly([(500, 200), (776, 355), (500, 510), (224, 355)], "#115E48", "#34D399", 220)

    # Appliances
    zone_colors = {
        "living": ("#34D399", "#059669", "#047857"),
        "kitchen": ("#38BDF8", "#0284C7", "#0369A1"),
        "climate": ("#FBBF24", "#D97706", "#B45309"),
        "utility": ("#94A3B8", "#64748B", "#475569"),
    }
    for ax, ay, zone in _place_appliances(appliances):
        c_top, c_left, c_right = zone_colors.get(zone, zone_colors["living"])
        poly([(ax, ay - 16), (ax + 12, ay - 9), (ax, ay - 2), (ax - 12, ay - 9)], c_top, "#FFFFFF")
        poly([(ax - 12, ay - 9), (ax, ay - 2), (ax, ay + 10), (ax - 12, ay + 3)], c_left)
        poly([(ax, ay - 2), (ax + 12, ay - 9), (ax + 12, ay + 3), (ax, ay + 10)], c_right)

    # Roof slab
    poly([(500, 80), (700, 195), (500, 310), (300, 195)], "#E2E8F0", "#94A3B8")
    poly([(500, 90), (684, 195), (500, 300), (316, 195)], "#CBD5E1", "#94A3B8", 210)
    poly([(300, 195), (500, 310), (500, 322), (300, 207)], "#94A3B8")
    poly([(500, 310), (700, 195), (700, 207), (500, 322)], "#64748B")

    # Rooftop Inverter
    poly([(488, 108), (500, 101), (512, 108), (500, 115)], "#10B981", "#059669")
    poly([(488, 108), (500, 115), (500, 136), (488, 129)], "#065F46")
    poly([(500, 115), (512, 108), (512, 129), (500, 136)], "#047857")

    # 30-degree tilted rooftop solar panels
    for panel in _compute_rooftop_panels(real_panel_count):
        poly(panel["shadow"], "#0F172A", None, 48)
        seg(panel["rail"][0], panel["rail"][1], "#0F172A", 3, 95)
        seg(panel["strut_l"][0], panel["strut_l"][1], "#64748B", 2, 255)
        seg(panel["strut_r"][0], panel["strut_r"][1], "#64748B", 2, 255)
        poly(panel["rim"], "#64748B", "#475569")
        poly(panel["poly"], "#0F2942", "#CBD5E1")
        p0, p1, p2, p3 = panel["poly"]
        mid_top = ((p0[0] + p1[0]) / 2.0, (p0[1] + p1[1]) / 2.0)
        mid_bot = ((p3[0] + p2[0]) / 2.0, (p3[1] + p2[1]) / 2.0)
        seg(mid_top, mid_bot, "#38BDF8", 1, 130)
        poly(panel["shine"], "#FFFFFF", None, 55)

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
