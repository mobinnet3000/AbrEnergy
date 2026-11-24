"""
AbarEnergy Solar Calculator PDF Export Service — Phase 13.

Generates a downloadable, branded PDF engineering report containing:
- Official AbarEnergy branding (corporate emerald palette)
- Date in both Gregorian and Solar Hijri (Jalali)
- Summary KPI banner
- Appliance load schedule with individual and total energy
- Solar array sizing formula and breakdown (P = E / (PSH × 0.76))
- Battery storage sizing formula and breakdown (B = (1.25 × E × D) / V)
- Technical assumptions and provisional status notice
- Proper Persian RTL shaping using arabic_reshaper and python-bidi
"""

import io
import os
from datetime import datetime
from decimal import Decimal
from typing import Any, Dict, List

import arabic_reshaper
from bidi.algorithm import get_display

import jdatetime
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import inch
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import (
    HRFlowable,
    KeepTogether,
    Paragraph,
    SimpleDocTemplate,
    Spacer,
    Table,
    TableStyle,
)


# Register Persian-compatible TTF font
FONT_REGISTERED = False
PERSIAN_FONT_NAME = "Helvetica"


def _init_fonts():
    global FONT_REGISTERED, PERSIAN_FONT_NAME
    if FONT_REGISTERED:
        return

    candidates = [
        ("Tahoma", "C:/Windows/Fonts/tahoma.ttf"),
        ("Arial", "C:/Windows/Fonts/arial.ttf"),
        ("DejaVuSans", "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"),
        ("FreeSans", "/usr/share/fonts/truetype/freefont/FreeSans.ttf"),
    ]

    for name, path in candidates:
        if os.path.exists(path):
            try:
                pdfmetrics.registerFont(TTFont(name, path))
                PERSIAN_FONT_NAME = name
                FONT_REGISTERED = True
                return
            except Exception:
                continue

    FONT_REGISTERED = True


# Initialize font on load
_init_fonts()


def fa(text: str) -> str:
    """Reshape and reorder Persian/Arabic text for RTL PDF rendering."""
    if not text:
        return ""
    try:
        reshaped = arabic_reshaper.reshape(str(text))
        return get_display(reshaped)
    except Exception:
        return str(text)


def generate_calculation_pdf(calc_data: Dict[str, Any]) -> bytes:
    """
    Generate an authoritative engineering calculation report PDF.

    calc_data structure:
        {
            "energy": {
                "total_energy_wh": Decimal/float,
                "total_energy_kwh": Decimal/float,
                "appliances": [
                    {"name": ..., "power_w": ..., "quantity": ..., "usage_hours": ..., "energy_wh": ...}
                ]
            },
            "solar": {
                "required_panel_power_w": Decimal/float,
                "required_panel_power_kw": Decimal/float,
                "psh": Decimal/float,
                "coefficient": 0.76,
                "formula": ...,
                "breakdown": ...
            },
            "battery": {
                "battery_type": ...,
                "nominal_voltage_v": 48/12,
                "autonomy_days": ...,
                "battery_capacity_ah": ...,
                "battery_energy_kwh": ...,
                "coefficient": 1.25,
                "formula": ...,
                "breakdown": ...
            },
            "city": optional str
        }
    """
    _init_fonts()
    buffer = io.BytesIO()

    # Document margins: 26 pt top/bottom, 36 pt left/right
    doc = SimpleDocTemplate(
        buffer,
        pagesize=A4,
        leftMargin=36,
        rightMargin=36,
        topMargin=26,
        bottomMargin=26,
    )

    # Styles
    styles = getSampleStyleSheet()
    font = PERSIAN_FONT_NAME

    brand_primary = colors.HexColor("#086634")
    brand_secondary = colors.HexColor("#064E26")
    brand_light = colors.HexColor("#EBF5F0")
    brand_accent = colors.HexColor("#D97706")
    text_dark = colors.HexColor("#0F172A")
    text_muted = colors.HexColor("#475569")
    border_color = colors.HexColor("#CBD5E1")

    style_title = ParagraphStyle(
        "ReportTitle",
        parent=styles["Normal"],
        fontName=font,
        fontSize=16,
        leading=20,
        textColor=colors.white,
        alignment=1,  # Center
    )

    style_subtitle = ParagraphStyle(
        "ReportSubtitle",
        parent=styles["Normal"],
        fontName=font,
        fontSize=9,
        leading=12,
        textColor=colors.HexColor("#A7F3D0"),
        alignment=1,
    )

    style_section_h = ParagraphStyle(
        "SectionHeader",
        parent=styles["Normal"],
        fontName=font,
        fontSize=11,
        leading=14,
        textColor=brand_primary,
        alignment=2,  # Right (RTL)
    )

    style_body_r = ParagraphStyle(
        "BodyRight",
        parent=styles["Normal"],
        fontName=font,
        fontSize=8.5,
        leading=11.5,
        textColor=text_dark,
        alignment=2,
    )

    style_body_c = ParagraphStyle(
        "BodyCenter",
        parent=styles["Normal"],
        fontName=font,
        fontSize=8.5,
        leading=11.5,
        textColor=text_dark,
        alignment=1,
    )

    style_body_l = ParagraphStyle(
        "BodyLeft",
        parent=styles["Normal"],
        fontName=font,
        fontSize=8.5,
        leading=11.5,
        textColor=text_dark,
        alignment=0,
    )

    style_th = ParagraphStyle(
        "TableHeader",
        parent=styles["Normal"],
        fontName=font,
        fontSize=8.5,
        leading=11,
        textColor=colors.white,
        alignment=1,
    )

    style_kpi_val = ParagraphStyle(
        "KpiValue",
        parent=styles["Normal"],
        fontName=font,
        fontSize=13,
        leading=16,
        textColor=brand_primary,
        alignment=1,
    )

    style_kpi_lbl = ParagraphStyle(
        "KpiLabel",
        parent=styles["Normal"],
        fontName=font,
        fontSize=8,
        leading=10,
        textColor=text_muted,
        alignment=1,
    )

    style_notice = ParagraphStyle(
        "NoticeText",
        parent=styles["Normal"],
        fontName=font,
        fontSize=7.5,
        leading=10.5,
        textColor=colors.HexColor("#78350F"),
        alignment=2,
    )

    elements: List[Any] = []

    # 1. Header Banner
    now_greg = datetime.now()
    now_jalali = jdatetime.datetime.now()
    date_str_fa = now_jalali.strftime("%Y/%m/%d - %H:%M")
    date_str_en = now_greg.strftime("%Y-%m-%d %H:%M")

    header_content = [
        [
            Paragraph(fa("ابر انرژی (AbarEnergy) — گزارش محاسبات مهندسی نیروگاه خورشیدی"), style_title),
        ],
        [
            Paragraph(
                fa(f"تاریخ محاسبه: {date_str_fa} هجری شمسی ({date_str_en} میلادی) | کد گزارش: ABR-CALC-PH13"),
                style_subtitle,
            ),
        ],
    ]
    header_table = Table(header_content, colWidths=[523])
    header_table.setStyle(
        TableStyle([
            ("BACKGROUND", (0, 0), (-1, -1), brand_primary),
            ("ALIGN", (0, 0), (-1, -1), "CENTER"),
            ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
            ("TOPPADDING", (0, 0), (-1, 0), 8),
            ("BOTTOMPADDING", (0, 1), (-1, 1), 7),
            ("LEFTPADDING", (0, 0), (-1, -1), 8),
            ("RIGHTPADDING", (0, 0), (-1, -1), 8),
        ])
    )
    elements.append(header_table)
    elements.append(Spacer(1, 8))

    # 2. Executive KPI Summary Cards
    energy_info = calc_data.get("energy", {})
    solar_info = calc_data.get("solar", {})
    battery_info = calc_data.get("battery", {})

    total_wh = float(energy_info.get("total_energy_wh", 0))
    total_kwh = float(energy_info.get("total_energy_kwh", total_wh / 1000))

    solar_w = float(solar_info.get("required_panel_power_w", 0))
    solar_kw = float(solar_info.get("required_panel_power_kw", solar_w / 1000))

    battery_type = battery_info.get("battery_type", "lithium")
    bat_type_name = "لیتیومی (Lithium)" if battery_type == "lithium" else "سیلدروباتری لیداسید (Lead-Acid)"
    bat_v = battery_info.get("nominal_voltage_v", 48 if battery_type == "lithium" else 12)
    bat_ah = float(battery_info.get("battery_capacity_ah", 0))
    bat_kwh = float(battery_info.get("battery_energy_kwh", (bat_ah * bat_v) / 1000))

    kpi_data = [
        [
            Paragraph(f"<b>{bat_ah:,.1f} Ah</b>", style_kpi_val),
            Paragraph(f"<b>{solar_w:,.1f} W</b>", style_kpi_val),
            Paragraph(f"<b>{total_wh:,.0f} Wh/day</b>", style_kpi_val),
        ],
        [
            Paragraph(fa(f"ظرفیت باتری ({bat_kwh:,.1f} kWh | {bat_v}V)"), style_kpi_lbl),
            Paragraph(fa(f"توان آرایه خورشیدی ({solar_kw:,.2f} kW)"), style_kpi_lbl),
            Paragraph(fa(f"مجموع مصرف روزانه ({total_kwh:,.2f} kWh/day)"), style_kpi_lbl),
        ],
    ]
    kpi_table = Table(kpi_data, colWidths=[174, 174, 175])
    kpi_table.setStyle(
        TableStyle([
            ("BACKGROUND", (0, 0), (-1, -1), brand_light),
            ("BOX", (0, 0), (-1, -1), 1, brand_primary),
            ("INNERGRID", (0, 0), (-1, -1), 0.5, border_color),
            ("ALIGN", (0, 0), (-1, -1), "CENTER"),
            ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
            ("TOPPADDING", (0, 0), (-1, -1), 5),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
        ])
    )
    elements.append(kpi_table)
    elements.append(Spacer(1, 9))

    # 3. Section 1: Electrical Load Schedule
    elements.append(Paragraph(fa("۱. جدول مصارف و توان تجهیزات الکتریکی (Load Schedule)"), style_section_h))
    elements.append(Spacer(1, 4))

    appliance_rows = [
        [
            Paragraph(fa("انرژی روزانه (Wh/day)"), style_th),
            Paragraph(fa("ساعت کارکرد در روز (h)"), style_th),
            Paragraph(fa("تعداد"), style_th),
            Paragraph(fa("توان مصرفی (W)"), style_th),
            Paragraph(fa("نام وسیله برقی"), style_th),
            Paragraph(fa("ردیف"), style_th),
        ]
    ]

    appliances = energy_info.get("appliances", [])
    for idx, item in enumerate(appliances, start=1):
        name = str(item.get("name", f"وسیله {idx}"))
        pw = float(item.get("power_w", 0))
        qty = int(item.get("quantity", 1))
        hrs = float(item.get("usage_hours", 0))
        ewh = float(item.get("energy_wh", pw * qty * hrs))

        appliance_rows.append([
            Paragraph(f"{ewh:,.1f}", style_body_c),
            Paragraph(f"{hrs:g}", style_body_c),
            Paragraph(f"{qty}", style_body_c),
            Paragraph(f"{pw:g}", style_body_c),
            Paragraph(fa(name), style_body_r),
            Paragraph(f"{idx}", style_body_c),
        ])

    # Total row
    appliance_rows.append([
        Paragraph(f"<b>{total_wh:,.1f} Wh/day</b>", style_body_c),
        Paragraph("-", style_body_c),
        Paragraph("-", style_body_c),
        Paragraph("-", style_body_c),
        Paragraph(fa("<b>مجموع کل مصرف روزانه (E)</b>"), style_body_r),
        Paragraph(fa("جمع"), style_body_c),
    ])

    app_table = Table(appliance_rows, colWidths=[105, 80, 45, 65, 190, 38])
    app_table.setStyle(
        TableStyle([
            ("BACKGROUND", (0, 0), (-1, 0), brand_secondary),
            ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
            ("ALIGN", (0, 0), (-1, -1), "CENTER"),
            ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
            ("GRID", (0, 0), (-1, -1), 0.5, border_color),
            ("ROWBACKGROUNDS", (0, 1), (-1, -2), [colors.white, colors.HexColor("#F8FAFC")]),
            ("BACKGROUND", (0, -1), (-1, -1), brand_light),
            ("TOPPADDING", (0, 0), (-1, -1), 3),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 3),
        ])
    )
    elements.append(app_table)
    elements.append(Spacer(1, 9))

    # 4. Section 2: Solar Array Sizing
    elements.append(Paragraph(fa("۲. محاسبات ظرفیت آرایه پنل خورشیدی (Solar Array Sizing)"), style_section_h))
    elements.append(Spacer(1, 4))

    psh_val = float(solar_info.get("psh", 5.0))
    solar_breakdown = solar_info.get("breakdown", "")

    solar_table_data = [
        [
            Paragraph(fa("<b>فرمول مصوب کارفرما:</b> P = E / (PSH × 0.76)"), style_body_r),
            Paragraph(fa("رابطه مهندسی"), style_body_r),
        ],
        [
            Paragraph(f"E = {total_wh:,.1f} Wh/day ({total_kwh:,.2f} kWh/day)", style_body_l),
            Paragraph(fa("انرژی مصرفی کل (E)"), style_body_r),
        ],
        [
            Paragraph(f"PSH = {psh_val:.2f} hours/day", style_body_l),
            Paragraph(fa("ساعت اوج تابش روزانه (PSH)"), style_body_r),
        ],
        [
            Paragraph(f"0.76 ({fa('ضریب عملکرد مصوب کارفرما')})", style_body_l),
            Paragraph(fa("ضریب عملکرد سیستم"), style_body_r),
        ],
        [
            Paragraph(f"<b>P = {solar_w:,.2f} Watts ({solar_kw:,.2f} kW)</b>", style_body_l),
            Paragraph(fa("توان آرایه خورشیدی مورد نیاز (P)"), style_body_r),
        ],
        [
            Paragraph(fa(f"گام محاسبه: {solar_breakdown}"), style_body_r),
            Paragraph(fa("روند محاسبه عددی"), style_body_r),
        ],
    ]
    solar_table = Table(solar_table_data, colWidths=[363, 160])
    solar_table.setStyle(
        TableStyle([
            ("GRID", (0, 0), (-1, -1), 0.5, border_color),
            ("BACKGROUND", (1, 0), (1, -1), brand_light),
            ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
            ("TOPPADDING", (0, 0), (-1, -1), 3),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 3),
            ("LEFTPADDING", (0, 0), (-1, -1), 6),
            ("RIGHTPADDING", (0, 0), (-1, -1), 6),
        ])
    )
    elements.append(solar_table)
    elements.append(Spacer(1, 9))

    # 5. Section 3: Battery Storage Sizing
    elements.append(Paragraph(fa("۳. محاسبات ذخیره‌ساز انرژی و بانک باتری (Battery Sizing)"), style_section_h))
    elements.append(Spacer(1, 4))

    d_val = float(battery_info.get("autonomy_days", 1.0))
    battery_breakdown = battery_info.get("breakdown", "")

    battery_table_data = [
        [
            Paragraph(fa("<b>فرمول مصوب کارفرما:</b> B(Ah) = (1.25 × E × D) / V"), style_body_r),
            Paragraph(fa("رابطه مهندسی"), style_body_r),
        ],
        [
            Paragraph(fa(bat_type_name), style_body_r),
            Paragraph(fa("فناوری و شیمی باتری انتخابی"), style_body_r),
        ],
        [
            Paragraph(f"V = {bat_v} Volts ({fa('ولتاژ نامی تعیین‌شده بانک باتری')})", style_body_l),
            Paragraph(fa("ولتاژ نامی بانک باتری (V)"), style_body_r),
        ],
        [
            Paragraph(f"D = {d_val:.2f} days", style_body_l),
            Paragraph(fa("مدت زمان پشتیبانی مستقل (D)"), style_body_r),
        ],
        [
            Paragraph(f"1.25 ({fa('ضریب ایمنی مصوب کارفرما')})", style_body_l),
            Paragraph(fa("ضریب ذخیره/ایمنی باتری"), style_body_r),
        ],
        [
            Paragraph(f"<b>B = {bat_ah:,.2f} Ah</b> ({fa('انرژی نامی')}: {bat_kwh:,.2f} kWh)", style_body_l),
            Paragraph(fa("ظرفیت آمپرساعت مورد نیاز (B)"), style_body_r),
        ],
        [
            Paragraph(fa(f"گام محاسبه: {battery_breakdown}"), style_body_r),
            Paragraph(fa("روند محاسبه عددی"), style_body_r),
        ],
    ]
    battery_table = Table(battery_table_data, colWidths=[363, 160])
    battery_table.setStyle(
        TableStyle([
            ("GRID", (0, 0), (-1, -1), 0.5, border_color),
            ("BACKGROUND", (1, 0), (1, -1), brand_light),
            ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
            ("TOPPADDING", (0, 0), (-1, -1), 3),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 3),
            ("LEFTPADDING", (0, 0), (-1, -1), 6),
            ("RIGHTPADDING", (0, 0), (-1, -1), 6),
        ])
    )
    elements.append(battery_table)
    elements.append(Spacer(1, 9))

    # 6. Technical Notice & Assumptions Box
    notice_content = [
        [
            Paragraph(
                fa(
                    "<b>یادداشت مهندسی و مفروضات محاسباتی:</b><br/>"
                    "• مقادیر فوق بر اساس روابط و ضرایب صریح ارائه‌شده توسط کارفرما "
                    "(P = E / (PSH × 0.76) و B = (1.25 × E × D) / V) محاسبه شده است.<br/>"
                    "• انرژی مصرفی بر مبنای کارکرد روزانه (Wh/day) و مدت خودمختاری به صورت روز (Days) فرض شده است.<br/>"
                    "• ولتاژ بانک باتری بر اساس دستور کارفرما برای لیتیومی دقیقاً ۴۸ ولت و برای لیداسید ۱۲ ولت اعمال گردیده است.<br/>"
                    "• محاسبات زیست‌محیطی (کاهش CO₂ و معادل درختکاری) تا زمان ابلاغ روش‌شناسی رسمی توسط کارفرما از گزارش حذف گردیده است."
                ),
                style_notice,
            )
        ]
    ]
    notice_table = Table(notice_content, colWidths=[523])
    notice_table.setStyle(
        TableStyle([
            ("BACKGROUND", (0, 0), (-1, -1), colors.HexColor("#FEF3C7")),
            ("BOX", (0, 0), (-1, -1), 1, brand_accent),
            ("TOPPADDING", (0, 0), (-1, -1), 6),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 6),
            ("LEFTPADDING", (0, 0), (-1, -1), 8),
            ("RIGHTPADDING", (0, 0), (-1, -1), 8),
        ])
    )
    elements.append(notice_table)
    elements.append(Spacer(1, 7))

    # 7. Document Footer / Sign-off
    elements.append(HRFlowable(width="100%", thickness=1, color=border_color, spaceAfter=4))
    footer_text = fa("شرکت مهندسی ابر انرژی (AbarEnergy) — طراحی و اجرای نیروگاه‌های خورشیدی و سیستم‌های انرژی تجدیدپذیر")
    elements.append(Paragraph(footer_text, style_body_c))

    doc.build(elements)
    return buffer.getvalue()
