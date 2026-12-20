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
    Frame,
    Image as RLImage,
    PageBreak,
    PageTemplate,
    Paragraph,
    SimpleDocTemplate,
    Spacer,
    Table,
    TableStyle,
)

from apps.calculator.isometric_renderer import build_isometric_reportlab_drawing
from apps.calculator.output_presenter import build_public_calculation_summary


class _LayeredTable(Table):
    """
    ReportLab Table with explicit engineering draw order:
    1. Cell background fills
    2. Grid / border lines
    3. Cell content (text / paragraphs / images) strictly on top so strokes never cut glyphs.
    """

    def draw(self):
        c = self.canv
        c.saveState()
        self._curweight = self._curcolor = self._curcellstyle = None
        renderCB = getattr(self, "_renderCB", None)
        if renderCB:
            renderCB(self, "startTable")
            renderCB(self, "startBG")
        self._makeShadow()
        self._makeRoundedCornersClip()
        self._drawBkgrnd()
        if renderCB:
            renderCB(self, "endBG")
        if renderCB:
            renderCB(self, "startLines")
        self._drawLines()
        if renderCB:
            renderCB(self, "endLines")
        if not self._spanCmds:
            if renderCB:
                for rowNo, (row, rowstyle, rowpos, rowheight) in enumerate(
                    zip(self._cellvalues, self._cellStyles, self._rowpositions[1:], self._rowHeights)
                ):
                    renderCB(self, "startRow", rowNo)
                    for colNo, (cellval, cellstyle, colpos, colwidth) in enumerate(
                        zip(row, rowstyle, self._colpositions[:-1], self._colWidths)
                    ):
                        renderCB(self, "startCell", rowNo, colNo, cellval, cellstyle, (colpos, rowpos), (colwidth, rowheight))
                        self._drawCell(cellval, cellstyle, (colpos, rowpos), (colwidth, rowheight))
                        renderCB(self, "endCell")
                    renderCB(self, "endRow")
            else:
                for row, rowstyle, rowpos, rowheight in zip(
                    self._cellvalues, self._cellStyles, self._rowpositions[1:], self._rowHeights
                ):
                    for cellval, cellstyle, colpos, colwidth in zip(
                        row, rowstyle, self._colpositions[:-1], self._colWidths
                    ):
                        self._drawCell(cellval, cellstyle, (colpos, rowpos), (colwidth, rowheight))
        else:
            if renderCB:
                for rowNo in range(self._nrows):
                    renderCB(self, "startRow", rowNo)
                    for colNo in range(self._ncols):
                        cellRect = self._spanRects[colNo, rowNo]
                        if cellRect is not None:
                            (x, y, width, height) = cellRect
                            cellval = self._cellvalues[rowNo][colNo]
                            cellstyle = self._cellStyles[rowNo][colNo]
                            renderCB(self, "startCell", rowNo, colNo, cellval, cellstyle, (x, y), (width, height))
                            self._drawCell(cellval, cellstyle, (x, y), (width, height))
                            renderCB(self, "endCell")
                    renderCB(self, "endRow")
            else:
                for rowNo in range(self._nrows):
                    for colNo in range(self._ncols):
                        cellRect = self._spanRects[colNo, rowNo]
                        if cellRect is not None:
                            (x, y, width, height) = cellRect
                            cellval = self._cellvalues[rowNo][colNo]
                            cellstyle = self._cellStyles[rowNo][colNo]
                            self._drawCell(cellval, cellstyle, (x, y), (width, height))
        if renderCB:
            renderCB(self, "endTable")
        c.restoreState()
        if self._roundingRectDef:
            self._restoreRoundingObscuredLines()


class _FlushDocTemplate(SimpleDocTemplate):
    """SimpleDocTemplate with zero frame padding so headings, tables, and notes align flush."""

    def addPageTemplates(self, pageTemplates):
        for tpl in pageTemplates:
            for fr in tpl.frames:
                fr.leftPadding = 0
                fr.rightPadding = 0
                fr.topPadding = 0
                fr.bottomPadding = 0
                fr._aW = fr._x2 - fr._x1
                fr._aH = fr._y2 - fr._y1
                fr._geom()
        return super().addPageTemplates(pageTemplates)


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

    page_w, page_h = A4
    margin_x = 36.0
    margin_top = 32.0
    margin_bottom = 38.0
    content_w = page_w - 2.0 * margin_x  # 523.2756 pt

    buffer = io.BytesIO()
    doc = _FlushDocTemplate(
        buffer,
        pagesize=A4,
        rightMargin=margin_x,
        leftMargin=margin_x,
        topMargin=margin_top,
        bottomMargin=margin_bottom,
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
        "ReportTitle", parent=styles["Normal"], fontName=font, fontSize=14, leading=20,
        textColor=brand_primary, alignment=primary_align,
    )
    style_subtitle = ParagraphStyle(
        "ReportSubtitle", parent=styles["Normal"], fontName=font, fontSize=8.5, leading=13,
        textColor=colors.HexColor("#334155"), alignment=primary_align,
    )
    style_section_h = ParagraphStyle(
        "SectionHeader", parent=styles["Normal"], fontName=font, fontSize=11, leading=16,
        textColor=brand_primary, alignment=primary_align,
    )
    style_body_primary = ParagraphStyle(
        "BodyPrimary", parent=styles["Normal"], fontName=font, fontSize=8.5, leading=12.5,
        textColor=text_dark, alignment=primary_align,
    )
    style_body_label = ParagraphStyle(
        "BodyLabel", parent=styles["Normal"], fontName=font, fontSize=8.5, leading=12.5,
        textColor=colors.HexColor("#0F172A"), alignment=primary_align,
    )
    style_body_c = ParagraphStyle(
        "BodyCenter", parent=styles["Normal"], fontName=font, fontSize=8.5, leading=12.5,
        textColor=text_dark, alignment=1,
    )
    style_th = ParagraphStyle(
        "TableHeader", parent=styles["Normal"], fontName=font, fontSize=8.2, leading=12,
        textColor=colors.white, alignment=1,
    )
    style_kpi_val = ParagraphStyle(
        "KpiValue", parent=styles["Normal"], fontName=font, fontSize=13, leading=17,
        textColor=brand_primary, alignment=1,
    )
    style_kpi_lbl = ParagraphStyle(
        "KpiLabel", parent=styles["Normal"], fontName=font, fontSize=7.5, leading=11,
        textColor=text_muted, alignment=1,
    )
    style_muted = ParagraphStyle(
        "MutedNote", parent=styles["Normal"], fontName=font, fontSize=7.8, leading=12,
        textColor=text_muted, alignment=primary_align,
    )

    elements: List[Any] = []

    # 1. Branded Header Banner with TRUE transparent official logo (NO white box / NO border)
    #    - fa / ar (RTL): logo top-right, title & meta right-aligned beside it
    #    - en (LTR): logo top-left, title & meta left-aligned beside it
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

    logo_col_w = 132.0
    title_col_w = content_w - logo_col_w - 24.0  # account for 12pt left + 12pt right banner padding
    logo_flowable: Any = Paragraph(f"<b>{brand['brand_en']}</b>", style_title)
    if brand.get("logo_path"):
        try:
            logo_flowable = RLImage(brand["logo_path"], width=114, height=34, kind="proportional")
            logo_flowable.hAlign = "RIGHT" if is_rtl else "LEFT"
        except Exception:
            pass

    title_block = [
        [Paragraph(txt(f"<b>{report_titles[loc]}</b>", font_size=14, max_width=title_col_w - 14), style_title)],
        [Paragraph(txt(meta_line, font_size=8.5, max_width=title_col_w - 14, is_html=False), style_subtitle)],
    ]
    title_subtable = _LayeredTable(title_block, colWidths=[title_col_w])
    title_subtable.setStyle(TableStyle([
        ("LEFTPADDING", (0, 0), (-1, -1), 0),
        ("RIGHTPADDING", (0, 0), (-1, -1), 0),
        ("TOPPADDING", (0, 0), (-1, -1), 2),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 2),
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
    ]))

    if is_rtl:
        header_cells = [[title_subtable, logo_flowable]]
        header_widths = [title_col_w + 12.0, logo_col_w + 12.0]
        header_style_cmds = [
            ("ALIGN", (0, 0), (0, 0), "RIGHT"),
            ("ALIGN", (1, 0), (1, 0), "RIGHT"),
            ("RIGHTPADDING", (0, 0), (0, 0), 14),
            ("LEFTPADDING", (0, 0), (0, 0), 12),
            ("LEFTPADDING", (1, 0), (1, 0), 8),
            ("RIGHTPADDING", (1, 0), (1, 0), 14),
        ]
    else:
        header_cells = [[logo_flowable, title_subtable]]
        header_widths = [logo_col_w + 12.0, title_col_w + 12.0]
        header_style_cmds = [
            ("ALIGN", (0, 0), (0, 0), "LEFT"),
            ("ALIGN", (1, 0), (1, 0), "LEFT"),
            ("LEFTPADDING", (0, 0), (0, 0), 14),
            ("RIGHTPADDING", (0, 0), (0, 0), 8),
            ("LEFTPADDING", (1, 0), (1, 0), 14),
            ("RIGHTPADDING", (1, 0), (1, 0), 12),
        ]

    header_table = _LayeredTable(header_cells, colWidths=header_widths)
    header_table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, -1), brand_light),
        ("LINEBELOW", (0, 0), (-1, -1), 2, brand_primary),
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ("TOPPADDING", (0, 0), (-1, -1), 12),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 12),
        *header_style_cmds,
    ]))
    elements.append(header_table)
    elements.append(Spacer(1, 12))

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

    kpi_w = content_w / 3.0
    kpi_inner = kpi_w - 12.0
    kpi_cells = [
        (
            Paragraph(f"<b>{total_kwh:,.2f} kWh/day</b>", style_kpi_val),
            Paragraph(txt(f"{kpi_labels[0]} ({total_wh:,.0f} Wh/d)", font_size=7.5, max_width=kpi_inner), style_kpi_lbl),
        ),
        (
            Paragraph(f"<b>{actual_kw:,.2f} kW</b>", style_kpi_val),
            Paragraph(txt(f"{kpi_labels[1]} (Min: {req_kw:,.2f} kW)", font_size=7.5, max_width=kpi_inner), style_kpi_lbl),
        ),
        (
            Paragraph(f"<b>{bat_ah:,.1f} Ah</b>", style_kpi_val),
            Paragraph(txt(f"{kpi_labels[2]} ({bat_kwh:,.2f} kWh)", font_size=7.5, max_width=kpi_inner), style_kpi_lbl),
        ),
    ]
    if is_rtl:
        kpi_cells = list(reversed(kpi_cells))

    kpi_table = _LayeredTable(
        [[c[0] for c in kpi_cells], [c[1] for c in kpi_cells]],
        colWidths=[kpi_w, kpi_w, content_w - 2.0 * kpi_w],
    )
    kpi_table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, -1), brand_light),
        ("BOX", (0, 0), (-1, -1), 1, brand_primary),
        ("INNERGRID", (0, 0), (-1, -1), 0.5, border_color),
        ("ALIGN", (0, 0), (-1, -1), "CENTER"),
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ("LEFTPADDING", (0, 0), (-1, -1), 5),
        ("RIGHTPADDING", (0, 0), (-1, -1), 5),
        ("TOPPADDING", (0, 0), (-1, 0), 8),
        ("BOTTOMPADDING", (0, 0), (-1, 0), 5),
        ("TOPPADDING", (0, 1), (-1, 1), 6),
        ("BOTTOMPADDING", (0, 1), (-1, 1), 7),
    ]))
    elements.append(kpi_table)
    elements.append(Spacer(1, 14))

    # 3. Section 1: Electrical Load Schedule
    elements.append(Paragraph(txt(f"<b>{s['sec_1']}</b>", font_size=11, max_width=content_w), style_section_h))
    elements.append(Spacer(1, 6))

    # Column widths tuned so every header fits cleanly on 1 line in fa, ar, and en (sum == content_w)
    pad_lr_load = 6.0
    if is_rtl:
        col_widths = [102.0, 96.0, 42.0, 74.0, content_w - 360.0, 46.0]
        header_row = [
            Paragraph(txt(s["col_energy"], font_size=8.2, max_width=col_widths[0] - 2 * pad_lr_load - 2), style_th),
            Paragraph(txt(s["col_hours"], font_size=8.2, max_width=col_widths[1] - 2 * pad_lr_load - 2), style_th),
            Paragraph(txt(s["col_qty"], font_size=8.2, max_width=col_widths[2] - 2 * pad_lr_load - 2), style_th),
            Paragraph(txt(s["col_power"], font_size=8.2, max_width=col_widths[3] - 2 * pad_lr_load - 2), style_th),
            Paragraph(txt(s["col_name"], font_size=8.2, max_width=col_widths[4] - 2 * pad_lr_load - 2), style_th),
            Paragraph(txt(s["col_idx"], font_size=8.2, max_width=col_widths[5] - 2 * pad_lr_load - 2), style_th),
        ]
        name_col_idx = 4
    else:
        col_widths = [46.0, content_w - 360.0, 74.0, 42.0, 96.0, 102.0]
        header_row = [
            Paragraph(txt(s["col_idx"], font_size=8.2, max_width=col_widths[0] - 2 * pad_lr_load - 2), style_th),
            Paragraph(txt(s["col_name"], font_size=8.2, max_width=col_widths[1] - 2 * pad_lr_load - 2), style_th),
            Paragraph(txt(s["col_power"], font_size=8.2, max_width=col_widths[2] - 2 * pad_lr_load - 2), style_th),
            Paragraph(txt(s["col_qty"], font_size=8.2, max_width=col_widths[3] - 2 * pad_lr_load - 2), style_th),
            Paragraph(txt(s["col_hours"], font_size=8.2, max_width=col_widths[4] - 2 * pad_lr_load - 2), style_th),
            Paragraph(txt(s["col_energy"], font_size=8.2, max_width=col_widths[5] - 2 * pad_lr_load - 2), style_th),
        ]
        name_col_idx = 1

    name_max_w = col_widths[name_col_idx] - 2 * pad_lr_load - 2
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
                Paragraph(txt(name, font_size=8.5, max_width=name_max_w, is_html=False), style_body_primary),
                Paragraph(f"{idx}", style_body_c),
            ])
        else:
            appliance_rows.append([
                Paragraph(f"{idx}", style_body_c),
                Paragraph(txt(name, font_size=8.5, max_width=name_max_w, is_html=False), style_body_primary),
                Paragraph(f"{pw:g}", style_body_c),
                Paragraph(f"{qty}", style_body_c),
                Paragraph(f"{hrs:g}", style_body_c),
                Paragraph(f"{ewh:,.1f}", style_body_c),
            ])

    badge_max_w = (col_widths[5] if is_rtl else col_widths[0]) - 2 * pad_lr_load - 2
    if is_rtl:
        appliance_rows.append([
            Paragraph(f"<b>{total_wh:,.1f} Wh/d</b>", style_body_c),
            Paragraph("-", style_body_c),
            Paragraph("-", style_body_c),
            Paragraph("-", style_body_c),
            Paragraph(txt(f"<b>{s['total_row_label']}</b>", font_size=8.5, max_width=name_max_w), style_body_primary),
            Paragraph(txt(s["total_badge"], font_size=8.2, max_width=badge_max_w), style_body_c),
        ])
    else:
        appliance_rows.append([
            Paragraph(txt(s["total_badge"], font_size=8.2, max_width=badge_max_w), style_body_c),
            Paragraph(txt(f"<b>{s['total_row_label']}</b>", font_size=8.5, max_width=name_max_w), style_body_primary),
            Paragraph("-", style_body_c),
            Paragraph("-", style_body_c),
            Paragraph("-", style_body_c),
            Paragraph(f"<b>{total_wh:,.1f} Wh/d</b>", style_body_c),
        ])

    app_table = _LayeredTable(appliance_rows, colWidths=col_widths, repeatRows=1)
    app_table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), brand_secondary),
        ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
        ("ALIGN", (0, 0), (-1, -1), "CENTER"),
        ("ALIGN", (name_col_idx, 1), (name_col_idx, -1), "RIGHT" if is_rtl else "LEFT"),
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ("GRID", (0, 0), (-1, -1), 0.5, border_color),
        ("ROWBACKGROUNDS", (0, 1), (-1, -2), [colors.white, colors.HexColor("#F8FAFC")]),
        ("BACKGROUND", (0, -1), (-1, -1), brand_light),
        ("LINEABOVE", (0, -1), (-1, -1), 0.8, brand_primary),
        ("LEFTPADDING", (0, 0), (-1, -1), pad_lr_load),
        ("RIGHTPADDING", (0, 0), (-1, -1), pad_lr_load),
        ("TOPPADDING", (0, 0), (-1, 0), 7),
        ("BOTTOMPADDING", (0, 0), (-1, 0), 7),
        ("TOPPADDING", (0, 1), (-1, -1), 6),
        ("BOTTOMPADDING", (0, 1), (-1, -1), 6),
    ]))
    elements.append(app_table)
    elements.append(Spacer(1, 14))

    # 4. Section 2: Recommended System & Equipment (NO formulas, NO 0.76/1.25, NO panel count text)
    sec2_titles = {
        "fa": "۲. مشخصات سیستم و تجهیزات پیشنهادی",
        "en": "2. Recommended System & Equipment Specifications",
        "ar": "٢. مواصفات النظام والمعدات المقترحة",
    }
    elements.append(Paragraph(txt(f"<b>{sec2_titles[loc]}</b>", font_size=11, max_width=content_w), style_section_h))
    elements.append(Spacer(1, 6))

    kv_label_w = 192.0
    kv_value_w = content_w - kv_label_w
    pad_lr_kv = 10.0
    kv_lbl_max = kv_label_w - 2 * pad_lr_kv - 2
    kv_val_max = kv_value_w - 2 * pad_lr_kv - 2

    def _kv_row(label_text: str, value_para: Paragraph) -> List[Any]:
        lbl_para = Paragraph(txt(label_text, font_size=8.5, max_width=kv_lbl_max), style_body_label)
        return [value_para, lbl_para] if is_rtl else [lbl_para, value_para]

    kv_widths = [kv_value_w, kv_label_w] if is_rtl else [kv_label_w, kv_value_w]
    lbl_col = 1 if is_rtl else 0
    val_col = 0 if is_rtl else 1

    kv_table_style = TableStyle([
        ("GRID", (0, 0), (-1, -1), 0.6, border_color),
        ("BACKGROUND", (lbl_col, 0), (lbl_col, -1), brand_light),
        ("ROWBACKGROUNDS", (val_col, 0), (val_col, -1), [colors.white, colors.HexColor("#F8FAFC")]),
        ("ALIGN", (lbl_col, 0), (lbl_col, -1), "RIGHT" if is_rtl else "LEFT"),
        ("ALIGN", (val_col, 0), (val_col, -1), "CENTER"),
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ("TOPPADDING", (0, 0), (-1, -1), 7),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 7),
        ("LEFTPADDING", (0, 0), (-1, -1), pad_lr_kv),
        ("RIGHTPADDING", (0, 0), (-1, -1), pad_lr_kv),
    ])

    spec_labels = {
        "fa": ("برند پنل پیشنهادی", "ظرفیت پیشنهادی سیستم خورشیدی", "نوع باتری", "روزهای پشتیبانی", "ظرفیت پیشنهادی باتری"),
        "en": ("Recommended Panel Brand", "Recommended Array Capacity", "Battery Chemistry", "Autonomy Duration", "Recommended Battery Bank"),
        "ar": ("العلامة التجارية للوح المقترح", "سعة المنظومة الشمسية", "نوع البطارية", "أيام الاستقلالية", "سعة بنك البطاريات"),
    }[loc]

    unconfigured_brand = {
        "fa": "ثبت نشده",
        "en": "Not specified",
        "ar": "غير محدد",
    }[loc]
    panel_brand = (solar_sum.get("panel_brand") or "").strip() or unconfigured_brand
    autonomy_str = f"{battery_sum['autonomy_days']:g} {'روز' if loc == 'fa' else ('أيام' if loc == 'ar' else 'days')}"
    spec_rows = [
        _kv_row(spec_labels[0], Paragraph(txt(f"<b>{panel_brand}</b>", font_size=8.5, max_width=kv_val_max), style_body_c)),
        _kv_row(spec_labels[1], Paragraph(f"<b>{actual_kw:,.2f} kW</b>", style_body_c)),
        _kv_row(spec_labels[2], Paragraph(txt(bat_type_name, font_size=8.5, max_width=kv_val_max), style_body_c)),
        _kv_row(spec_labels[3], Paragraph(txt(autonomy_str, font_size=8.5, max_width=kv_val_max), style_body_c)),
        _kv_row(spec_labels[4], Paragraph(f"<b>{bat_ah:,.1f} Ah</b> ({bat_kwh:,.2f} kWh)", style_body_c)),
    ]
    spec_table = _LayeredTable(spec_rows, colWidths=kv_widths)
    spec_table.setStyle(kv_table_style)
    elements.append(spec_table)

    # Page 2: PSH Zone Classification (official name only) + Environmental Estimate (NO estimation factors) + Isometric Visualization
    elements.append(PageBreak())

    zone_rows = []
    has_zone = bool(psh_zone and psh_zone.get("name"))
    has_env = bool(env_impact.get("available"))

    if has_zone:
        zone_lbl = {"fa": "زون تابش خورشیدی", "en": "Solar Irradiance Zone", "ar": "منطقة الإشعاع الشمسي"}[loc]
        zone_rows.append(_kv_row(zone_lbl, Paragraph(txt(f"<b>{psh_zone['name']}</b>", font_size=8.5, max_width=kv_val_max), style_body_c)))

    if has_env:
        co2_lbl = {"fa": "برآورد کاهش انتشار CO2 سالانه", "en": "Estimated Annual CO2e Avoided", "ar": "تقدير خفض انبعاثات CO2 السنوي"}[loc]
        tree_lbl = {"fa": "معادل تقریبی درختان شهری (US EPA)", "en": "Estimated Urban Tree Equivalent (US EPA)", "ar": "المكافئ التقريبي للأشجار الحضرية"}[loc]

        co2_kg = env_impact.get("annual_co2_avoided_kg", 0)
        co2_t = env_impact.get("annual_co2_avoided_tonnes", 0)
        trees = env_impact.get("urban_tree_equivalent_annual", 0)
        unit_tree = "درخت / سال" if loc == "fa" else ("شجرة / سنة" if loc == "ar" else "urban trees / yr")
        zone_rows.append(_kv_row(co2_lbl, Paragraph(f"<b>{co2_kg:,.2f} kg CO2e/yr</b> ({co2_t:,.3f} t/yr)", style_body_c)))
        zone_rows.append(_kv_row(tree_lbl, Paragraph(txt(f"<b>{trees:,.1f}</b> {unit_tree}", font_size=8.5, max_width=kv_val_max), style_body_c)))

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

        elements.append(Paragraph(txt(f"<b>{sec3_title}</b>", font_size=11, max_width=content_w), style_section_h))
        elements.append(Spacer(1, 6))

        zone_table = _LayeredTable(zone_rows, colWidths=kv_widths)
        zone_table.setStyle(kv_table_style)
        elements.append(zone_table)
        elements.append(Spacer(1, 14))

    # 5. Section 4: Isometric Building & Solar Panels Visualization
    sec4_titles = {
        "fa": "۴. نمای ایزومتریک ساختمان، تجهیزات و آرایه خورشیدی",
        "en": "4. Isometric Building, Equipment & Rooftop Solar Layout",
        "ar": "٤. المنظور الأيزومتري للمبنى والمعدات والألواح الشمسية",
    }
    elements.append(Paragraph(txt(f"<b>{sec4_titles[loc]}</b>", font_size=11, max_width=content_w), style_section_h))
    elements.append(Spacer(1, 6))

    real_panel_count = calc_data.get("solar", {}).get("panel_count", calc_data.get("panel_count", 0))
    iso_drawing = build_isometric_reportlab_drawing(
        appliances=appliances,
        real_panel_count=real_panel_count,
        width=content_w - 8.0,
        height=295.0,
    )
    iso_table = _LayeredTable([[iso_drawing]], colWidths=[content_w])
    iso_table.setStyle(TableStyle([
        ("ALIGN", (0, 0), (-1, -1), "CENTER"),
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ("LEFTPADDING", (0, 0), (-1, -1), 4),
        ("RIGHTPADDING", (0, 0), (-1, -1), 4),
        ("TOPPADDING", (0, 0), (-1, -1), 4),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 4),
    ]))
    elements.append(iso_table)
    elements.append(Spacer(1, 10))

    advisory_map = {
        "fa": "توجه: مقادیر فوق برآورد مهندسی اولیه بر اساس بار مصرفی انتخاب‌شده و رده تابش منطقه است. نصب نهایی پس از بازدید فنی کارشناسان AbarEnergy انجام می‌شود.",
        "en": "Note: Values above represent preliminary engineering sizing based on selected loads and regional solar zone. Final installation follows site inspection by AbarEnergy engineers.",
        "ar": "ملاحظة: القيم المذكورة تمثل تقديراً هندسياً أولياً بناءً على الأحمال المختارة والمنطقة الشمسية. يتم التنفيذ النهائي بعد المعاينة الفنية.",
    }
    elements.append(Paragraph(txt(advisory_map[loc], font_size=7.8, max_width=content_w), style_muted))

    def _draw_footer(canvas_obj, doc_obj):
        canvas_obj.saveState()
        canvas_obj.setStrokeColor(border_color)
        canvas_obj.setLineWidth(0.6)
        canvas_obj.line(margin_x, 28, page_w - margin_x, 28)
        canvas_obj.setFont(font, 7.5)
        canvas_obj.setFillColor(text_muted)
        footer_left = f"{brand['brand_en']} | {brand['site_url']}"
        footer_right = f"Page {doc_obj.page}"
        canvas_obj.drawString(margin_x, 16, footer_left)
        canvas_obj.drawRightString(page_w - margin_x, 16, footer_right)
        canvas_obj.restoreState()

    doc.build(elements, onFirstPage=_draw_footer, onLaterPages=_draw_footer)
    return buffer.getvalue()
