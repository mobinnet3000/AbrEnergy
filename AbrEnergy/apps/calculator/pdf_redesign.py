"""
Phase 28 Redesigned PDF Engineering Report Renderer for AbarEnergy.

- Uses Unified Public Output Presenter (output_presenter.py).
- Never exposes raw PSH, internal formulas, 0.76/1.25 coefficients, or panel count text.
- Includes official AbarEnergy logo, brand name, and site_url from SiteSettings.
- Includes documented environmental impact estimate (Ember/OWID + US EPA) when available.
- Includes vector Isometric Solar Building with 30°-tilted rooftop panels (2/4/8/12 buckets).
- Supports Persian (RTL), Arabic (RTL), and English (LTR) with proper font shaping.
"""

import io
from datetime import datetime
from typing import Any, Dict, List

import jdatetime
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.platypus import (
    Image as RLImage,
    PageBreak,
    Paragraph,
    SimpleDocTemplate,
    Spacer,
    Table,
    TableStyle,
)

from apps.calculator.isometric_renderer import build_isometric_reportlab_drawing
from apps.calculator.output_presenter import build_public_calculation_summary


def generate_redesigned_calculation_pdf(calc_data: Dict[str, Any], lang: str = "fa") -> bytes:
    from apps.calculator import pdf_service

    pdf_service._init_fonts()
    loc = lang if lang in ("fa", "en", "ar") else "fa"
    is_rtl = loc in ("fa", "ar")
    s = pdf_service._PDF_STRINGS[loc]
    summary = build_public_calculation_summary(calc_data, lang=loc)
    brand = summary["brand"]
    energy_sum = summary["energy"]
    solar_sum = summary["solar"]
    battery_sum = summary["battery"]
    psh_zone = summary["psh_zone"]
    env_impact = summary["environmental_impact"]

    buffer = io.BytesIO()
    doc = SimpleDocTemplate(
        buffer,
        pagesize=A4,
        rightMargin=36,
        leftMargin=36,
        topMargin=32,
        bottomMargin=38,
        title=f"{brand['brand_en']} Solar System Report",
        author=brand["brand_en"],
    )

    font = pdf_service.PERSIAN_FONT_NAME
    styles = getSampleStyleSheet()
    brand_primary = colors.HexColor("#065F46")
    brand_secondary = colors.HexColor("#0F172A")
    brand_light = colors.HexColor("#ECFDF5")
    border_color = colors.HexColor("#CBD5E1")
    text_dark = colors.HexColor("#1E293B")
    text_muted = colors.HexColor("#64748B")
    primary_align = 2 if is_rtl else 0

    def txt(text_val: str, font_size: float = 8.5, max_width: float = 500, is_html: bool = True) -> str:
        return pdf_service._format_text(
            text_val, loc, font_name=font, font_size=font_size, max_width=max_width, is_html=is_html
        )

    style_title = ParagraphStyle(
        "ReportTitle", parent=styles["Normal"], fontName=font, fontSize=14, leading=19,
        textColor=colors.white, alignment=primary_align,
    )
    style_subtitle = ParagraphStyle(
        "ReportSubtitle", parent=styles["Normal"], fontName=font, fontSize=8.5, leading=12,
        textColor=colors.HexColor("#A7F3D0"), alignment=primary_align,
    )
    style_section_h = ParagraphStyle(
        "SectionHeader", parent=styles["Normal"], fontName=font, fontSize=11, leading=15,
        textColor=brand_primary, alignment=primary_align,
    )
    style_body_primary = ParagraphStyle(
        "BodyPrimary", parent=styles["Normal"], fontName=font, fontSize=8.5, leading=12,
        textColor=text_dark, alignment=primary_align,
    )
    style_body_c = ParagraphStyle(
        "BodyCenter", parent=styles["Normal"], fontName=font, fontSize=8.5, leading=12,
        textColor=text_dark, alignment=1,
    )
    style_body_l = ParagraphStyle(
        "BodyLeft", parent=styles["Normal"], fontName=font, fontSize=8.5, leading=12,
        textColor=text_dark, alignment=0,
    )
    style_th = ParagraphStyle(
        "TableHeader", parent=styles["Normal"], fontName=font, fontSize=8.5, leading=11,
        textColor=colors.white, alignment=1,
    )
    style_kpi_val = ParagraphStyle(
        "KpiValue", parent=styles["Normal"], fontName=font, fontSize=13, leading=17,
        textColor=brand_primary, alignment=1,
    )
    style_kpi_lbl = ParagraphStyle(
        "KpiLabel", parent=styles["Normal"], fontName=font, fontSize=8, leading=10.5,
        textColor=text_muted, alignment=1,
    )
    style_muted = ParagraphStyle(
        "MutedNote", parent=styles["Normal"], fontName=font, fontSize=7.8, leading=11,
        textColor=text_muted, alignment=primary_align,
    )

    elements: List[Any] = []

    # 1. Branded Header Banner with Official Logo & Site URL
    now_greg = datetime.now()
    now_jalali = jdatetime.datetime.now()
    date_str = now_jalali.strftime("%Y/%m/%d") if loc == "fa" else now_greg.strftime("%Y-%m-%d")
    city_name = summary["city"].strip()
    city_prefix = str(s["city_prefix"]).lstrip(" |")
    city_part = f" | {city_prefix}{city_name}" if city_name else ""

    report_titles = {
        "fa": "گزارش مهندسی سیستم خورشیدی",
        "en": "Solar Energy System Engineering Report",
        "ar": "التقرير الهندسي لنظام الطاقة الشمسية",
    }
    meta_line = f"{brand['brand_local']} • {brand['site_display']} • {date_str}{city_part}"

    logo_flowable: Any = Paragraph(f"<b>{brand['brand_en']}</b>", style_title)
    if brand.get("logo_path"):
        try:
            logo_img = RLImage(brand["logo_path"], width=102, height=42, kind="proportional")
            logo_flowable = Table([[logo_img]], colWidths=[118])
            logo_flowable.setStyle(TableStyle([
                ("BACKGROUND", (0, 0), (-1, -1), colors.white),
                ("ALIGN", (0, 0), (-1, -1), "CENTER"),
                ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
                ("TOPPADDING", (0, 0), (-1, -1), 6),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 6),
                ("LEFTPADDING", (0, 0), (-1, -1), 8),
                ("RIGHTPADDING", (0, 0), (-1, -1), 8),
            ]))
        except Exception:
            pass

    title_block = [
        [Paragraph(txt(f"<b>{report_titles[loc]}</b>", font_size=14, max_width=385), style_title)],
        [Paragraph(txt(meta_line, font_size=8.5, max_width=385, is_html=False), style_subtitle)],
    ]
    title_subtable = Table(title_block, colWidths=[395])
    title_subtable.setStyle(TableStyle([
        ("LEFTPADDING", (0, 0), (-1, -1), 0),
        ("RIGHTPADDING", (0, 0), (-1, -1), 0),
        ("TOPPADDING", (0, 0), (-1, -1), 1),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 1),
    ]))

    header_cells = [[title_subtable, logo_flowable]] if is_rtl else [[logo_flowable, title_subtable]]
    header_widths = [405, 118] if is_rtl else [118, 405]
    header_table = Table(header_cells, colWidths=header_widths)
    header_table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, -1), brand_primary),
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ("ALIGN", (1 if is_rtl else 0, 0), (1 if is_rtl else 0, 0), "CENTER"),
        ("TOPPADDING", (0, 0), (-1, -1), 10),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 10),
        ("LEFTPADDING", (0, 0), (-1, -1), 10),
        ("RIGHTPADDING", (0, 0), (-1, -1), 10),
    ]))
    elements.append(header_table)
    elements.append(Spacer(1, 10))

    # 2. Executive KPI Summary (3 cards — NO panel count text, NO raw PSH)
    total_wh = energy_sum["total_energy_wh"]
    total_kwh = energy_sum["total_energy_kwh"]
    req_kw = solar_sum["required_panel_power_kw"]
    actual_kw = solar_sum["actual_array_capacity_kw"]
    bat_ah = battery_sum["battery_capacity_ah"]
    bat_kwh = battery_sum["battery_energy_kwh"]
    bat_type = battery_sum["battery_type"]
    bat_type_name = s["bat_lithium"] if bat_type == "lithium" else s["bat_lead_acid"]

    kpi_labels = {
        "fa": ("مصرف روزانه", "ظرفیت سیستم خورشیدی", "ظرفیت بانک باتری"),
        "en": ("Daily Consumption", "Recommended Solar Capacity", "Battery Bank Capacity"),
        "ar": ("الاستهلاك اليومي", "سعة النظام الشمسي", "سعة بنك البطاريات"),
    }[loc]

    kpi_cells = [
        (
            Paragraph(f"<b>{total_kwh:,.2f} kWh/day</b>", style_kpi_val),
            Paragraph(txt(f"{kpi_labels[0]} ({total_wh:,.0f} Wh/d)", max_width=155), style_kpi_lbl),
        ),
        (
            Paragraph(f"<b>{actual_kw:,.2f} kW</b>", style_kpi_val),
            Paragraph(txt(f"{kpi_labels[1]} (Min: {req_kw:,.2f} kW)", max_width=155), style_kpi_lbl),
        ),
        (
            Paragraph(f"<b>{bat_ah:,.1f} Ah</b>", style_kpi_val),
            Paragraph(txt(f"{kpi_labels[2]} ({bat_kwh:,.2f} kWh)", max_width=155), style_kpi_lbl),
        ),
    ]
    if is_rtl:
        kpi_cells = list(reversed(kpi_cells))

    kpi_table = Table([[c[0] for c in kpi_cells], [c[1] for c in kpi_cells]], colWidths=[174, 175, 174])
    kpi_table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, -1), brand_light),
        ("BOX", (0, 0), (-1, -1), 1, brand_primary),
        ("INNERGRID", (0, 0), (-1, -1), 0.5, border_color),
        ("ALIGN", (0, 0), (-1, -1), "CENTER"),
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ("TOPPADDING", (0, 0), (-1, -1), 6),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 6),
    ]))
    elements.append(kpi_table)
    elements.append(Spacer(1, 10))

    # 3. Section 1: Electrical Load Schedule
    elements.append(Paragraph(txt(f"<b>{s['sec_1']}</b>"), style_section_h))
    elements.append(Spacer(1, 4))

    if is_rtl:
        header_row = [
            Paragraph(txt(s["col_energy"], max_width=91), style_th),
            Paragraph(txt(s["col_hours"], max_width=66), style_th),
            Paragraph(txt(s["col_qty"], max_width=31), style_th),
            Paragraph(txt(s["col_power"], max_width=51), style_th),
            Paragraph(txt(s["col_name"], max_width=164), style_th),
            Paragraph(txt(s["col_idx"], max_width=36), style_th),
        ]
        col_widths = [105, 80, 45, 65, 178, 50]
    else:
        header_row = [
            Paragraph(txt(s["col_idx"], max_width=36), style_th),
            Paragraph(txt(s["col_name"], max_width=164), style_th),
            Paragraph(txt(s["col_power"], max_width=51), style_th),
            Paragraph(txt(s["col_qty"], max_width=31), style_th),
            Paragraph(txt(s["col_hours"], max_width=66), style_th),
            Paragraph(txt(s["col_energy"], max_width=91), style_th),
        ]
        col_widths = [50, 178, 65, 45, 80, 105]

    appliance_rows = [header_row]
    appliances = summary["appliances"]
    for idx, item in enumerate(appliances, start=1):
        name = str(item.get("name") or s["appliance_fallback"].format(idx=idx))
        pw = float(item.get("power_w", 0))
        qty = int(item.get("quantity", 1))
        hrs = float(item.get("usage_hours", 0))
        ewh = float(item.get("daily_wh", pw * qty * hrs))
        if is_rtl:
            appliance_rows.append([
                Paragraph(f"{ewh:,.1f}", style_body_c),
                Paragraph(f"{hrs:g}", style_body_c),
                Paragraph(f"{qty}", style_body_c),
                Paragraph(f"{pw:g}", style_body_c),
                Paragraph(txt(name, max_width=164, is_html=False), style_body_primary),
                Paragraph(f"{idx}", style_body_c),
            ])
        else:
            appliance_rows.append([
                Paragraph(f"{idx}", style_body_c),
                Paragraph(txt(name, max_width=164, is_html=False), style_body_primary),
                Paragraph(f"{pw:g}", style_body_c),
                Paragraph(f"{qty}", style_body_c),
                Paragraph(f"{hrs:g}", style_body_c),
                Paragraph(f"{ewh:,.1f}", style_body_c),
            ])

    if is_rtl:
        appliance_rows.append([
            Paragraph(f"<b>{total_wh:,.1f} Wh/d</b>", style_body_c),
            Paragraph("-", style_body_c),
            Paragraph("-", style_body_c),
            Paragraph("-", style_body_c),
            Paragraph(txt(f"<b>{s['total_row_label']}</b>", max_width=164), style_body_primary),
            Paragraph(txt(s["total_badge"], max_width=36), style_body_c),
        ])
    else:
        appliance_rows.append([
            Paragraph(txt(s["total_badge"], max_width=36), style_body_c),
            Paragraph(txt(f"<b>{s['total_row_label']}</b>", max_width=164), style_body_primary),
            Paragraph("-", style_body_c),
            Paragraph("-", style_body_c),
            Paragraph("-", style_body_c),
            Paragraph(f"<b>{total_wh:,.1f} Wh/d</b>", style_body_c),
        ])

    app_table = Table(appliance_rows, colWidths=col_widths)
    app_table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), brand_secondary),
        ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
        ("ALIGN", (0, 0), (-1, -1), "CENTER"),
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ("GRID", (0, 0), (-1, -1), 0.5, border_color),
        ("ROWBACKGROUNDS", (0, 1), (-1, -2), [colors.white, colors.HexColor("#F8FAFC")]),
        ("BACKGROUND", (0, -1), (-1, -1), brand_light),
        ("TOPPADDING", (0, 0), (-1, -1), 4),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 4),
    ]))
    elements.append(app_table)
    elements.append(Spacer(1, 10))

    # 4. Section 2: Recommended System & Equipment (NO formulas, NO 0.76/1.25, NO panel count text)
    sec2_titles = {
        "fa": "۲. مشخصات سیستم و تجهیزات پیشنهادی",
        "en": "2. Recommended System & Equipment Specifications",
        "ar": "٢. مواصفات النظام والمعدات المقترحة",
    }
    elements.append(Paragraph(txt(f"<b>{sec2_titles[loc]}</b>"), style_section_h))
    elements.append(Spacer(1, 4))

    def _kv_row(label_text: str, value_para: Paragraph) -> List[Any]:
        lbl_para = Paragraph(txt(label_text, max_width=155), style_body_primary)
        return [value_para, lbl_para] if is_rtl else [lbl_para, value_para]

    kv_widths = [353, 170] if is_rtl else [170, 353]
    lbl_col = 1 if is_rtl else 0

    spec_labels = {
        "fa": ("مدل پنل پیشنهادی", "ظرفیت پیشنهادی سیستم خورشیدی", "نوع باتری", "روزهای پشتیبانی", "ظرفیت پیشنهادی باتری"),
        "en": ("Recommended Solar Panel", "Recommended Array Capacity", "Battery Chemistry", "Autonomy Duration", "Recommended Battery Bank"),
        "ar": ("طراز اللوح المقترح", "سعة المنظومة الشمسية", "نوع البطارية", "أيام الاستقلالية", "سعة بنك البطاريات"),
    }[loc]

    panel_display = f"{solar_sum['panel_brand']} — {solar_sum['panel_model_name']} ({solar_sum['panel_rated_power_w']:,.0f} W)"
    autonomy_str = f"{battery_sum['autonomy_days']:g} {'روز' if loc == 'fa' else ('أيام' if loc == 'ar' else 'days')}"
    spec_rows = [
        _kv_row(spec_labels[0], Paragraph(txt(panel_display, max_width=340, is_html=False), style_body_primary)),
        _kv_row(spec_labels[1], Paragraph(f"<b>{actual_kw:,.2f} kW</b>", style_body_l)),
        _kv_row(spec_labels[2], Paragraph(txt(bat_type_name, max_width=340), style_body_primary)),
        _kv_row(spec_labels[3], Paragraph(txt(autonomy_str, max_width=340), style_body_primary)),
        _kv_row(spec_labels[4], Paragraph(f"<b>{bat_ah:,.1f} Ah</b> ({bat_kwh:,.2f} kWh)", style_body_l)),
    ]
    spec_table = Table(spec_rows, colWidths=kv_widths)
    spec_table.setStyle(TableStyle([
        ("GRID", (0, 0), (-1, -1), 0.5, border_color),
        ("BACKGROUND", (lbl_col, 0), (lbl_col, -1), brand_light),
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ("TOPPADDING", (0, 0), (-1, -1), 4),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 4),
        ("LEFTPADDING", (0, 0), (-1, -1), 6),
        ("RIGHTPADDING", (0, 0), (-1, -1), 6),
    ]))
    elements.append(spec_table)

    # Page 2: PSH Zone Classification (official name only) + Environmental Estimate (NO estimation factors) + Isometric Visualization
    elements.append(PageBreak())

    zone_rows = []
    has_zone = bool(psh_zone and psh_zone.get("name"))
    has_env = bool(env_impact.get("available"))

    if has_zone:
        zone_lbl = {"fa": "زون تابش خورشیدی", "en": "Solar Irradiance Zone", "ar": "منطقة الإشعاع الشمسي"}[loc]
        zone_rows.append(_kv_row(zone_lbl, Paragraph(txt(f"<b>{psh_zone['name']}</b>", max_width=340), style_body_primary)))

    if has_env:
        co2_lbl = {"fa": "برآورد کاهش انتشار CO2 سالانه", "en": "Estimated Annual CO2e Avoided", "ar": "تقدير خفض انبعاثات CO2 السنوي"}[loc]
        tree_lbl = {"fa": "معادل تقریبی درختان شهری (US EPA)", "en": "Estimated Urban Tree Equivalent (US EPA)", "ar": "المكافئ التقريبي للأشجار الحضرية"}[loc]

        co2_kg = env_impact.get("annual_co2_avoided_kg", 0)
        co2_t = env_impact.get("annual_co2_avoided_tonnes", 0)
        trees = env_impact.get("urban_tree_equivalent_annual", 0)
        unit_tree = "درخت / سال" if loc == "fa" else ("شجرة / سنة" if loc == "ar" else "urban trees / yr")
        zone_rows.append(_kv_row(co2_lbl, Paragraph(f"<b>{co2_kg:,.2f} kg CO2e/yr</b> ({co2_t:,.3f} t/yr)", style_body_l)))
        zone_rows.append(_kv_row(tree_lbl, Paragraph(txt(f"<b>{trees:,.1f}</b> {unit_tree}", max_width=340), style_body_primary)))

    if zone_rows:
        if has_zone and has_env:
            sec3_title = {
                "fa": "۳. دسته‌بندی زون تابش و برآورد اثرات محیط‌زیستی",
                "en": "3. Solar Zone Classification & Estimated Environmental Impact",
                "ar": "٣. تصنيف المنطقة الشمسية والتقدير البيئي",
            }[loc]
        elif has_zone:
            sec3_title = {
                "fa": "۳. دسته‌بندی زون تابش",
                "en": "3. Solar Zone Classification",
                "ar": "٣. تصنيف المنطقة الشمسية",
            }[loc]
        else:
            sec3_title = {
                "fa": "۳. برآورد اثرات محیط‌زیستی",
                "en": "3. Estimated Environmental Impact",
                "ar": "٣. التقدير البيئي",
            }[loc]

        elements.append(Paragraph(txt(f"<b>{sec3_title}</b>"), style_section_h))
        elements.append(Spacer(1, 4))

        zone_table = Table(zone_rows, colWidths=kv_widths)
        zone_table.setStyle(TableStyle([
            ("GRID", (0, 0), (-1, -1), 0.5, border_color),
            ("BACKGROUND", (lbl_col, 0), (lbl_col, -1), brand_light),
            ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
            ("TOPPADDING", (0, 0), (-1, -1), 4),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 4),
            ("LEFTPADDING", (0, 0), (-1, -1), 6),
            ("RIGHTPADDING", (0, 0), (-1, -1), 6),
        ]))
        elements.append(zone_table)
        elements.append(Spacer(1, 10))

    # 5. Section 4: Isometric Building & Solar Panels Visualization
    sec4_titles = {
        "fa": "۴. نمای ایزومتریک ساختمان، تجهیزات و آرایه خورشیدی",
        "en": "4. Isometric Building, Equipment & Rooftop Solar Layout",
        "ar": "٤. المنظور الأيزومتري للمبنى والمعدات والألواح الشمسية",
    }
    elements.append(Paragraph(txt(f"<b>{sec4_titles[loc]}</b>"), style_section_h))
    elements.append(Spacer(1, 6))

    real_panel_count = calc_data.get("solar", {}).get("panel_count", calc_data.get("panel_count", 0))
    iso_drawing = build_isometric_reportlab_drawing(
        appliances=appliances,
        real_panel_count=real_panel_count,
        width=515.0,
        height=295.0,
    )
    iso_table = Table([[iso_drawing]], colWidths=[523])
    iso_table.setStyle(TableStyle([
        ("ALIGN", (0, 0), (-1, -1), "CENTER"),
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ("LEFTPADDING", (0, 0), (-1, -1), 4),
        ("RIGHTPADDING", (0, 0), (-1, -1), 4),
        ("TOPPADDING", (0, 0), (-1, -1), 4),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 4),
    ]))
    elements.append(iso_table)
    elements.append(Spacer(1, 8))

    advisory_map = {
        "fa": "توجه: مقادیر فوق برآورد مهندسی اولیه بر اساس بار مصرفی انتخاب‌شده و رده تابش منطقه است. نصب نهایی پس از بازدید فنی کارشناسان AbarEnergy انجام می‌شود.",
        "en": "Note: Values above represent preliminary engineering sizing based on selected loads and regional solar zone. Final installation follows site inspection by AbarEnergy engineers.",
        "ar": "ملاحظة: القيم المذكورة تمثل تقديراً هندسياً أولياً بناءً على الأحمال المختارة والمنطقة الشمسية. يتم التنفيذ النهائي بعد المعاينة الفنية.",
    }
    elements.append(Paragraph(txt(advisory_map[loc], font_size=7.8, max_width=510), style_muted))

    def _draw_footer(canvas_obj, doc_obj):
        canvas_obj.saveState()
        canvas_obj.setStrokeColor(border_color)
        canvas_obj.setLineWidth(0.6)
        canvas_obj.line(36, 28, A4[0] - 36, 28)
        canvas_obj.setFont(font, 7.5)
        canvas_obj.setFillColor(text_muted)
        footer_left = f"{brand['brand_en']} | {brand['site_url']}"
        footer_right = f"Page {doc_obj.page}"
        canvas_obj.drawString(36, 16, footer_left)
        canvas_obj.drawRightString(A4[0] - 36, 16, footer_right)
        canvas_obj.restoreState()

    doc.build(elements, onFirstPage=_draw_footer, onLaterPages=_draw_footer)
    return buffer.getvalue()
