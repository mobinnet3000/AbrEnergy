# -*- coding: utf-8 -*-
"""
Bilingual Markdown-to-DOCX Generator for AbrEnergy Documentation
Supports:
- Persian RTL (.docx) with w:bidi, w:bidiVisual tables, Vazirmatn + w:cs fonts, LTR code blocks
- English LTR (.docx) with Segoe UI / Calibri, standard LTR tables, code blocks
- Headings (H1-H4), paragraphs, bold, inline code, links, bullet/numbered lists,
  GitHub-style callouts/blockquotes, Markdown tables, and embedded PNG/JPG screenshots.
"""

import os
import re
import sys
from pathlib import Path
from docx import Document
from docx.shared import Inches, Pt, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.oxml import OxmlElement, parse_xml
from docx.oxml.ns import nsdecls, qn

BRAND_EMERALD = (5, 150, 105)
DARK_EMERALD = (4, 120, 87)
SLATE_900 = (15, 23, 42)
SLATE_700 = (51, 65, 85)
SLATE_500 = (100, 116, 139)
AMBER_800 = (146, 64, 14)


def set_section_rtl(section, is_rtl: bool):
    sectPr = section._sectPr
    bidi = sectPr.find(qn("w:bidi"))
    if is_rtl:
        if bidi is None:
            bidi = OxmlElement("w:bidi")
            sectPr.append(bidi)
        bidi.set(qn("w:val"), "1")
    else:
        if bidi is not None:
            sectPr.remove(bidi)


def set_paragraph_direction(p, is_rtl: bool, align=None):
    pPr = p._p.get_or_add_pPr()
    bidi = pPr.find(qn("w:bidi"))
    if is_rtl:
        if bidi is None:
            bidi = OxmlElement("w:bidi")
            pPr.append(bidi)
        bidi.set(qn("w:val"), "1")
        p.paragraph_format.alignment = align if align is not None else WD_ALIGN_PARAGRAPH.RIGHT
    else:
        if bidi is not None:
            pPr.remove(bidi)
        p.paragraph_format.alignment = align if align is not None else WD_ALIGN_PARAGRAPH.LEFT


def set_table_rtl(table, is_rtl: bool):
    tblPr = table._tbl.tblPr
    bidiVisual = tblPr.find(qn("w:bidiVisual"))
    if is_rtl:
        if bidiVisual is None:
            bidiVisual = OxmlElement("w:bidiVisual")
            tblPr.append(bidiVisual)
    else:
        if bidiVisual is not None:
            tblPr.remove(bidiVisual)


def set_cell_background(cell, hex_color: str):
    shading = parse_xml(f'<w:shd {nsdecls("w")} w:fill="{hex_color}"/>')
    cell._tc.get_or_add_tcPr().append(shading)


def set_cell_margins(cell, top=90, bottom=90, left=130, right=130):
    tcPr = cell._tc.get_or_add_tcPr()
    tcMar = OxmlElement("w:tcMar")
    for side, val in [("top", top), ("bottom", bottom), ("left", left), ("right", right)]:
        node = OxmlElement(f"w:{side}")
        node.set(qn("w:w"), str(val))
        node.set(qn("w:type"), "dxa")
        tcMar.append(node)
    tcPr.append(tcMar)


def set_cell_borders(cell, color="CBD5E1", sz="4"):
    tcPr = cell._tc.get_or_add_tcPr()
    tcBorders = parse_xml(
        f'<w:tcBorders {nsdecls("w")}>'
        f'<w:top w:val="single" w:sz="{sz}" w:space="0" w:color="{color}"/>'
        f'<w:bottom w:val="single" w:sz="{sz}" w:space="0" w:color="{color}"/>'
        f'<w:left w:val="single" w:sz="{sz}" w:space="0" w:color="{color}"/>'
        f'<w:right w:val="single" w:sz="{sz}" w:space="0" w:color="{color}"/>'
        f"</w:tcBorders>"
    )
    tcPr.append(tcBorders)


def format_run(
    run,
    is_rtl: bool,
    size_pt=10.5,
    bold=False,
    italic=False,
    color_rgb=SLATE_700,
    is_code=False,
):
    font_name = "Consolas" if is_code else ("Vazirmatn" if is_rtl else "Segoe UI")
    run.font.name = font_name
    run.font.size = Pt(size_pt)
    run.bold = bold
    run.italic = italic
    run.font.color.rgb = RGBColor(*color_rgb)

    rPr = run._r.get_or_add_rPr()
    rFonts = rPr.find(qn("w:rFonts"))
    if rFonts is None:
        rFonts = OxmlElement("w:rFonts")
        rPr.append(rFonts)
    rFonts.set(qn("w:ascii"), font_name)
    rFonts.set(qn("w:hAnsi"), font_name)
    rFonts.set(qn("w:cs"), "Vazirmatn" if (is_rtl and not is_code) else font_name)

    if is_rtl and not is_code:
        rtl_elm = rPr.find(qn("w:rtl"))
        if rtl_elm is None:
            rtl_elm = OxmlElement("w:rtl")
            rPr.append(rtl_elm)
        rtl_elm.set(qn("w:val"), "1")


TOKEN_RE = re.compile(r"(`[^`]+`|\*\*[^*]+\*\*|\[[^\]]+\]\([^)]+\))")


def add_inline_runs(p, text: str, is_rtl: bool, base_size=10.5, base_color=SLATE_700, base_bold=False):
    pos = 0
    for m in TOKEN_RE.finditer(text):
        if m.start() > pos:
            r = p.add_run(text[pos : m.start()])
            format_run(r, is_rtl, size_pt=base_size, bold=base_bold, color_rgb=base_color)
        tok = m.group(0)
        if tok.startswith("`") and tok.endswith("`"):
            r = p.add_run(tok[1:-1])
            format_run(r, is_rtl=False, size_pt=max(9.0, base_size - 1.0), bold=False, color_rgb=DARK_EMERALD, is_code=True)
        elif tok.startswith("**") and tok.endswith("**"):
            r = p.add_run(tok[2:-2])
            format_run(r, is_rtl, size_pt=base_size, bold=True, color_rgb=SLATE_900)
        elif tok.startswith("["):
            lm = re.match(r"\[([^\]]+)\]\(([^)]+)\)", tok)
            if lm:
                label, _url = lm.group(1), lm.group(2)
                r = p.add_run(label)
                format_run(r, is_rtl, size_pt=base_size, bold=base_bold, color_rgb=DARK_EMERALD)
            else:
                r = p.add_run(tok)
                format_run(r, is_rtl, size_pt=base_size, bold=base_bold, color_rgb=base_color)
        pos = m.end()
    if pos < len(text):
        r = p.add_run(text[pos:])
        format_run(r, is_rtl, size_pt=base_size, bold=base_bold, color_rgb=base_color)


def add_heading_block(doc, text: str, level: int, is_rtl: bool):
    h = doc.add_heading(level=min(level, 4))
    set_paragraph_direction(h, is_rtl)
    h.paragraph_format.space_before = Pt(14 if level <= 2 else 10)
    h.paragraph_format.space_after = Pt(5)
    size_map = {1: 18, 2: 14, 3: 12, 4: 11}
    color_map = {1: BRAND_EMERALD, 2: SLATE_900, 3: DARK_EMERALD, 4: SLATE_700}
    add_inline_runs(
        h,
        text.strip(),
        is_rtl,
        base_size=size_map.get(level, 11),
        base_color=color_map.get(level, SLATE_900),
        base_bold=True,
    )


def add_code_block(doc, lines: list[str], lang: str):
    tbl = doc.add_table(rows=1, cols=1)
    tbl.alignment = WD_TABLE_ALIGNMENT.CENTER
    set_table_rtl(tbl, False)
    cell = tbl.cell(0, 0)
    set_cell_background(cell, "F1F5F9")
    set_cell_margins(cell, top=100, bottom=100, left=140, right=140)
    set_cell_borders(cell, color="CBD5E1", sz="4")
    p = cell.paragraphs[0]
    set_paragraph_direction(p, False, align=WD_ALIGN_PARAGRAPH.LEFT)
    p.paragraph_format.space_before = Pt(0)
    p.paragraph_format.space_after = Pt(0)
    p.paragraph_format.line_spacing = 1.15
    code_text = "\n".join(lines) if lines else " "
    if lang == "mermaid":
        r_hdr = p.add_run("[Mermaid Diagram]\n")
        format_run(r_hdr, False, size_pt=8.5, bold=True, color_rgb=DARK_EMERALD, is_code=True)
    r = p.add_run(code_text)
    format_run(r, False, size_pt=8.5, color_rgb=SLATE_900, is_code=True)
    sp = doc.add_paragraph()
    sp.paragraph_format.space_after = Pt(4)


def add_callout_block(doc, lines: list[str], is_rtl: bool):
    tbl = doc.add_table(rows=1, cols=1)
    tbl.alignment = WD_TABLE_ALIGNMENT.CENTER
    set_table_rtl(tbl, is_rtl)
    cell = tbl.cell(0, 0)
    joined = "\n".join(lines)
    bg = "FEF3C7" if ("[!WARNING]" in joined or "[!CAUTION]" in joined) else "ECFDF5"
    border_col = "F59E0B" if bg == "FEF3C7" else "10B981"
    set_cell_background(cell, bg)
    set_cell_margins(cell, top=110, bottom=110, left=160, right=160)
    set_cell_borders(cell, color=border_col, sz="6")
    p = cell.paragraphs[0]
    set_paragraph_direction(p, is_rtl)
    p.paragraph_format.line_spacing = 1.25
    clean_text = re.sub(r"^\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\]\s*", "", joined).strip()
    add_inline_runs(p, clean_text, is_rtl, base_size=10, base_color=SLATE_900)
    sp = doc.add_paragraph()
    sp.paragraph_format.space_after = Pt(4)


def add_table_block(doc, rows_raw: list[str], is_rtl: bool):
    parsed = []
    for line in rows_raw:
        stripped = line.strip()
        if not stripped.startswith("|"):
            continue
        cells = [c.strip() for c in stripped.strip("|").split("|")]
        if all(re.match(r"^:?-{2,}:?$", c or "-") for c in cells):
            continue
        parsed.append(cells)
    if not parsed:
        return
    ncols = max(len(r) for r in parsed)
    tbl = doc.add_table(rows=len(parsed), cols=ncols)
    tbl.alignment = WD_TABLE_ALIGNMENT.CENTER
    set_table_rtl(tbl, is_rtl)

    for r_idx, row_cells in enumerate(parsed):
        for c_idx in range(ncols):
            val = row_cells[c_idx] if c_idx < len(row_cells) else ""
            cell = tbl.cell(r_idx, c_idx)
            set_cell_margins(cell, top=80, bottom=80, left=100, right=100)
            set_cell_borders(cell, color="CBD5E1", sz="4")
            p = cell.paragraphs[0]
            set_paragraph_direction(p, is_rtl)
            p.paragraph_format.space_before = Pt(0)
            p.paragraph_format.space_after = Pt(0)
            if r_idx == 0:
                set_cell_background(cell, "059669")
                add_inline_runs(p, val, is_rtl, base_size=9.5, base_color=(255, 255, 255), base_bold=True)
            else:
                set_cell_background(cell, "F8FAFC" if r_idx % 2 == 1 else "FFFFFF")
                add_inline_runs(p, val, is_rtl, base_size=9.0, base_color=SLATE_900)
    sp = doc.add_paragraph()
    sp.paragraph_format.space_after = Pt(4)


def add_image_block(doc, md_path: Path, alt: str, img_rel: str, is_rtl: bool):
    img_path = (md_path.parent / img_rel).resolve()
    if not img_path.exists():
        # Try relative to repo root if path started with docs/
        repo_root = Path(__file__).resolve().parent.parent
        alt_path = (repo_root / img_rel.lstrip("/")).resolve()
        if alt_path.exists():
            img_path = alt_path
    if img_path.exists() and img_path.is_file():
        p_img = doc.add_paragraph()
        set_paragraph_direction(p_img, is_rtl, align=WD_ALIGN_PARAGRAPH.CENTER)
        p_img.paragraph_format.space_before = Pt(6)
        p_img.paragraph_format.space_after = Pt(2)
        run = p_img.add_run()
        run.add_picture(str(img_path), width=Inches(5.8))
        if alt:
            p_cap = doc.add_paragraph()
            set_paragraph_direction(p_cap, is_rtl, align=WD_ALIGN_PARAGRAPH.CENTER)
            p_cap.paragraph_format.space_after = Pt(8)
            r_cap = p_cap.add_run(alt)
            format_run(r_cap, is_rtl, size_pt=9.0, italic=True, color_rgb=SLATE_500)


def configure_header_footer(doc, title: str, is_rtl: bool):
    sec = doc.sections[0]
    hdr = sec.header.paragraphs[0]
    set_paragraph_direction(hdr, is_rtl)
    r_h = hdr.add_run(f"AbrEnergy — {title}")
    format_run(r_h, is_rtl, size_pt=8.5, color_rgb=SLATE_500)

    ftr = sec.footer.paragraphs[0]
    set_paragraph_direction(ftr, is_rtl, align=WD_ALIGN_PARAGRAPH.CENTER)
    r_f = ftr.add_run("© AbrEnergy Platform Documentation")
    format_run(r_f, is_rtl, size_pt=8.5, color_rgb=SLATE_500)


def convert_md_to_docx(md_path: Path, docx_path: Path, is_rtl: bool):
    text = md_path.read_text(encoding="utf-8")
    lines = text.splitlines()

    doc = Document()
    for sec in doc.sections:
        sec.top_margin = Inches(0.85)
        sec.bottom_margin = Inches(0.85)
        sec.left_margin = Inches(0.85)
        sec.right_margin = Inches(0.85)
        set_section_rtl(sec, is_rtl)

    doc_title = md_path.stem
    for ln in lines:
        if ln.startswith("# "):
            doc_title = ln[2:].strip()
            break
    configure_header_footer(doc, doc_title, is_rtl)

    i = 0
    n = len(lines)
    while i < n:
        line = lines[i]
        stripped = line.strip()

        if not stripped:
            i += 1
            continue

        # Horizontal rule
        if re.match(r"^---+$", stripped):
            p = doc.add_paragraph()
            set_paragraph_direction(p, is_rtl)
            p.paragraph_format.space_before = Pt(2)
            p.paragraph_format.space_after = Pt(2)
            i += 1
            continue

        # Fenced code block
        if stripped.startswith("```"):
            lang = stripped[3:].strip().lower()
            code_lines = []
            i += 1
            while i < n and not lines[i].strip().startswith("```"):
                code_lines.append(lines[i])
                i += 1
            i += 1  # skip closing ```
            add_code_block(doc, code_lines, lang)
            continue

        # Image line
        img_m = re.match(r"^!\[([^\]]*)\]\(([^)]+)\)$", stripped)
        if img_m:
            add_image_block(doc, md_path, img_m.group(1), img_m.group(2), is_rtl)
            i += 1
            continue

        # Heading
        hm = re.match(r"^(#{1,4})\s+(.*)$", line)
        if hm:
            add_heading_block(doc, hm.group(2), len(hm.group(1)), is_rtl)
            i += 1
            continue

        # Blockquote / Callout
        if stripped.startswith(">"):
            quote_lines = []
            while i < n and lines[i].strip().startswith(">"):
                quote_lines.append(re.sub(r"^>\s?", "", lines[i].strip()))
                i += 1
            add_callout_block(doc, quote_lines, is_rtl)
            continue

        # Markdown Table
        if stripped.startswith("|") and i + 1 < n and lines[i + 1].strip().startswith("|"):
            tbl_lines = []
            while i < n and lines[i].strip().startswith("|"):
                tbl_lines.append(lines[i])
                i += 1
            add_table_block(doc, tbl_lines, is_rtl)
            continue

        # Bullet list
        bm = re.match(r"^(\s*)[-*]\s+(.*)$", line)
        if bm:
            indent_lvl = len(bm.group(1)) // 2
            p = doc.add_paragraph()
            set_paragraph_direction(p, is_rtl)
            p.paragraph_format.space_before = Pt(1)
            p.paragraph_format.space_after = Pt(2)
            p.paragraph_format.line_spacing = 1.2
            if is_rtl:
                p.paragraph_format.right_indent = Inches(0.22 * (indent_lvl + 1))
            else:
                p.paragraph_format.left_indent = Inches(0.22 * (indent_lvl + 1))
            bullet_prefix = "• "
            r_b = p.add_run(bullet_prefix)
            format_run(r_b, is_rtl, size_pt=10.5, bold=True, color_rgb=BRAND_EMERALD)
            add_inline_runs(p, bm.group(2), is_rtl)
            i += 1
            continue

        # Numbered list
        nm = re.match(r"^(\s*)(\d+)\.\s+(.*)$", line)
        if nm:
            indent_lvl = len(nm.group(1)) // 2
            p = doc.add_paragraph()
            set_paragraph_direction(p, is_rtl)
            p.paragraph_format.space_before = Pt(1)
            p.paragraph_format.space_after = Pt(2)
            p.paragraph_format.line_spacing = 1.2
            if is_rtl:
                p.paragraph_format.right_indent = Inches(0.22 * (indent_lvl + 1))
            else:
                p.paragraph_format.left_indent = Inches(0.22 * (indent_lvl + 1))
            r_n = p.add_run(f"{nm.group(2)}. ")
            format_run(r_n, is_rtl, size_pt=10.5, bold=True, color_rgb=DARK_EMERALD)
            add_inline_runs(p, nm.group(3), is_rtl)
            i += 1
            continue

        # Normal paragraph (join consecutive plain lines)
        para_lines = [stripped]
        i += 1
        while i < n:
            nxt = lines[i].strip()
            if (
                not nxt
                or nxt.startswith("#")
                or nxt.startswith(">")
                or nxt.startswith("|")
                or nxt.startswith("```")
                or re.match(r"^[-*]\s+", nxt)
                or re.match(r"^\d+\.\s+", nxt)
                or re.match(r"^---+$", nxt)
                or re.match(r"^!\[", nxt)
            ):
                break
            para_lines.append(nxt)
            i += 1
        p = doc.add_paragraph()
        set_paragraph_direction(p, is_rtl)
        p.paragraph_format.space_before = Pt(2)
        p.paragraph_format.space_after = Pt(4)
        p.paragraph_format.line_spacing = 1.25
        add_inline_runs(p, " ".join(para_lines), is_rtl)

    docx_path.parent.mkdir(parents=True, exist_ok=True)
    doc.save(str(docx_path))


def main():
    targets = sys.argv[1:] or ["docs/user-guides", "docs/reports/phase-12.36"]
    converted = 0
    for target in targets:
        root = Path(target)
        if not root.exists():
            continue
        for md_file in sorted(root.rglob("*.md")):
            # Determine RTL vs LTR: -fa.md or README.md (bilingual Persian-first) -> RTL; -en.md -> LTR
            name_lower = md_file.name.lower()
            is_rtl = not name_lower.endswith("-en.md")
            docx_file = md_file.with_suffix(".docx")
            convert_md_to_docx(md_file, docx_file, is_rtl=is_rtl)
            converted += 1
            print(f"[{'RTL' if is_rtl else 'LTR'}] {md_file} -> {docx_file}")
    print(f"Total DOCX generated: {converted}")


if __name__ == "__main__":
    main()
