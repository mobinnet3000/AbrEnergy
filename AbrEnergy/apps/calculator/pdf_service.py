"""
AbarEnergy Solar Calculator PDF Export Service.

Generates a downloadable, branded PDF engineering report containing:
- Official AbarEnergy branding (corporate emerald palette)
- Date in Gregorian and Solar Hijri (Jalali for Persian)
- Summary KPI banner
- Appliance load schedule with individual and total energy
- Solar array sizing formula and breakdown (P = E / (PSH × 0.76))
- Battery storage sizing formula and breakdown (B = (1.25 × E × D) / V)
- Technical assumptions and engineering boundaries notice
- Proper Persian/Arabic RTL shaping using arabic_reshaper and python-bidi
"""

import html
import io
import logging
import math
import os
import re
from datetime import datetime
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

import arabic_reshaper
from bidi.algorithm import get_display
import jdatetime
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import (
    HRFlowable,
    Image as RLImage,
    PageBreak,
    Paragraph,
    SimpleDocTemplate,
    Spacer,
    Table,
    TableStyle,
)

logger = logging.getLogger(__name__)

# Portable font resolution state
FONT_REGISTERED = False
PERSIAN_FONT_NAME = "Helvetica"
BOLD_FONT_NAME = "Helvetica-Bold"
RESOLVED_FONT_PATH: Optional[str] = None
RESOLVED_BOLD_FONT_PATH: Optional[str] = None
HAS_REAL_BOLD = False
SUPPORTS_RTL_UNICODE = False
FONT_DIAGNOSTICS: List[str] = []

_ARABIC_SCRIPT_RE = re.compile(r"[\u0600-\u06FF\u0750-\u077F\uFB50-\uFDFF\uFE70-\uFEFF]")


def get_font_family_candidates() -> List[Tuple[str, str, Optional[str]]]:
    """
    Build deterministic, cross-platform ordered list of (family_name, regular_path, bold_path).

    Policy:
    1. Explicit environment / Django setting overrides (if set)
    2. Project-bundled Vazirmatn (primary deterministic font across Windows/Linux/Docker)
    3. Project-bundled fallback fonts (DejaVuSans, NotoSansArabic, FreeSans)
    4. System Linux/macOS/Windows fallback fonts (Windows Tahoma is last-resort only)
    """
    candidates: List[Tuple[str, str, Optional[str]]] = []

    # 1. Explicit environment or Django setting override
    env_font = os.environ.get("ABAR_PDF_FONT_PATH", "").strip()
    env_bold = os.environ.get("ABAR_PDF_FONT_BOLD_PATH", "").strip() or None
    if env_font:
        candidates.append(("CustomPDFFont", env_font, env_bold))

    try:
        from django.conf import settings

        cfg_font = getattr(settings, "PDF_FONT_PATH", None)
        cfg_bold = getattr(settings, "PDF_FONT_BOLD_PATH", None)
        if cfg_font:
            candidates.append(("ConfiguredPDFFont", str(cfg_font), str(cfg_bold) if cfg_bold else None))
    except Exception:
        pass

    # 2. Project-bundled fonts (primary deterministic choice across all OSes)
    app_dir = Path(__file__).resolve().parent
    base_dir = app_dir.parent.parent
    bundled_dirs = [
        app_dir / "fonts",
        base_dir / "static" / "fonts",
    ]
    bundled_families = [
        ("Vazirmatn", "Vazirmatn-Regular.ttf", "Vazirmatn-Bold.ttf"),
        ("DejaVuSans", "DejaVuSans.ttf", "DejaVuSans-Bold.ttf"),
        ("NotoSansArabic", "NotoSansArabic-Regular.ttf", "NotoSansArabic-Bold.ttf"),
        ("FreeSans", "FreeSans.ttf", "FreeSansBold.ttf"),
    ]
    for folder in bundled_dirs:
        for font_name, reg_file, bold_file in bundled_families:
            candidates.append((font_name, str(folder / reg_file), str(folder / bold_file)))

    # 3. Linux / Docker standard font paths (e.g., fonts-dejavu-core, fonts-noto, fonts-freefont-ttf)
    candidates.extend([
        (
            "Vazirmatn",
            "/usr/share/fonts/truetype/vazirmatn/Vazirmatn-Regular.ttf",
            "/usr/share/fonts/truetype/vazirmatn/Vazirmatn-Bold.ttf",
        ),
        (
            "NotoSansArabic",
            "/usr/share/fonts/truetype/noto/NotoSansArabic-Regular.ttf",
            "/usr/share/fonts/truetype/noto/NotoSansArabic-Bold.ttf",
        ),
        (
            "DejaVuSans",
            "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
            "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
        ),
        (
            "DejaVuSans",
            "/usr/share/fonts/dejavu/DejaVuSans.ttf",
            "/usr/share/fonts/dejavu/DejaVuSans-Bold.ttf",
        ),
        (
            "FreeSans",
            "/usr/share/fonts/truetype/freefont/FreeSans.ttf",
            "/usr/share/fonts/truetype/freefont/FreeSansBold.ttf",
        ),
    ])

    # 4. macOS standard font paths
    candidates.extend([
        ("ArialUnicode", "/Library/Fonts/Arial Unicode.ttf", None),
        ("Tahoma", "/System/Library/Fonts/Supplemental/Tahoma.ttf", "/System/Library/Fonts/Supplemental/Tahoma Bold.ttf"),
        ("Arial", "/System/Library/Fonts/Supplemental/Arial.ttf", "/System/Library/Fonts/Supplemental/Arial Bold.ttf"),
    ])

    # 5. Windows OS font paths (last-resort fallback; never overrides bundled Vazirmatn)
    windir = Path(os.environ.get("WINDIR", r"C:\Windows"))
    candidates.extend([
        ("Tahoma", str(windir / "Fonts" / "tahoma.ttf"), str(windir / "Fonts" / "tahomabd.ttf")),
        ("Arial", str(windir / "Fonts" / "arial.ttf"), str(windir / "Fonts" / "arialbd.ttf")),
    ])

    return candidates


def _get_font_candidates() -> List[Tuple[str, str]]:
    """Backward-compatible wrapper returning (font_name, regular_path) pairs."""
    return [(name, reg_path) for name, reg_path, _ in get_font_family_candidates()]


def _register_ttfont_safe(font_name: str, font_path: str, force: bool = False) -> None:
    """Register a TTFont without failing on duplicate registration."""
    if not force and font_name in pdfmetrics.getRegisteredFontNames():
        return
    pdfmetrics.registerFont(TTFont(font_name, font_path))


def _init_fonts(
    force: bool = False,
    candidates: Optional[List[Tuple[str, str, Optional[str]]]] = None,
) -> None:
    global FONT_REGISTERED, PERSIAN_FONT_NAME, BOLD_FONT_NAME
    global RESOLVED_FONT_PATH, RESOLVED_BOLD_FONT_PATH, HAS_REAL_BOLD
    global SUPPORTS_RTL_UNICODE, FONT_DIAGNOSTICS

    if FONT_REGISTERED and not force:
        return

    PERSIAN_FONT_NAME = "Helvetica"
    BOLD_FONT_NAME = "Helvetica-Bold"
    RESOLVED_FONT_PATH = None
    RESOLVED_BOLD_FONT_PATH = None
    HAS_REAL_BOLD = False
    SUPPORTS_RTL_UNICODE = False
    FONT_DIAGNOSTICS = []

    font_candidates = candidates if candidates is not None else get_font_family_candidates()

    for name, reg_path, bold_path in font_candidates:
        if not reg_path:
            continue
        if not os.path.exists(reg_path):
            if name in ("CustomPDFFont", "ConfiguredPDFFont"):
                msg = f"Configured PDF font {name} not found at {reg_path}"
                logger.warning(msg)
                FONT_DIAGNOSTICS.append(msg)
            continue

        try:
            _register_ttfont_safe(name, reg_path, force=force)
        except Exception as exc:
            msg = f"Failed to register PDF regular font {name} ({reg_path}): {exc}"
            logger.warning(msg)
            FONT_DIAGNOSTICS.append(msg)
            continue

        bold_name = name
        resolved_bold: Optional[str] = None
        real_bold = False
        if bold_path and os.path.exists(bold_path):
            candidate_bold_name = f"{name}-Bold"
            try:
                _register_ttfont_safe(candidate_bold_name, bold_path, force=force)
                bold_name = candidate_bold_name
                resolved_bold = bold_path
                real_bold = True
            except Exception as exc:
                msg = f"Failed to register PDF bold font {candidate_bold_name} ({bold_path}): {exc}"
                logger.warning(msg)
                FONT_DIAGNOSTICS.append(msg)
        elif bold_path:
            msg = f"Bold font file missing for {name} at {bold_path}; <b> will fall back to regular weight."
            logger.warning(msg)
            FONT_DIAGNOSTICS.append(msg)

        pdfmetrics.registerFontFamily(
            name,
            normal=name,
            bold=bold_name,
            italic=name,
            boldItalic=bold_name,
        )

        PERSIAN_FONT_NAME = name
        BOLD_FONT_NAME = bold_name
        RESOLVED_FONT_PATH = reg_path
        RESOLVED_BOLD_FONT_PATH = resolved_bold
        HAS_REAL_BOLD = real_bold
        SUPPORTS_RTL_UNICODE = True
        FONT_REGISTERED = True
        return

    msg = "No Unicode RTL TTF font found for PDF generation; falling back to built-in Helvetica (Latin only)."
    logger.warning(msg)
    FONT_DIAGNOSTICS.append(msg)
    FONT_REGISTERED = True


def get_pdf_font_status() -> Dict[str, Any]:
    """Return resolved PDF font metadata for diagnostics and tests."""
    _init_fonts()
    return {
        "font_name": PERSIAN_FONT_NAME,
        "bold_font_name": BOLD_FONT_NAME,
        "font_path": RESOLVED_FONT_PATH,
        "bold_font_path": RESOLVED_BOLD_FONT_PATH,
        "has_real_bold": HAS_REAL_BOLD,
        "supports_rtl_unicode": SUPPORTS_RTL_UNICODE,
        "diagnostics": list(FONT_DIAGNOSTICS),
    }


# Initialize font on load
_init_fonts()


def _token_width(word: str, is_bold: bool, font_name: str, font_size: float) -> float:
    """Measure a token using its actual weight when the bold font is registered."""
    if is_bold:
        bold_name = f"{font_name}-Bold"
        if bold_name in pdfmetrics.getRegisteredFontNames():
            return pdfmetrics.stringWidth(word, bold_name, font_size)
    return pdfmetrics.stringWidth(word, font_name, font_size)


def _split_long_word(word: str, is_bold: bool, font_name: str, font_size: float, max_width: float) -> List[str]:
    """Hard-split an unbroken token that exceeds max_width so text never overflows cell borders."""
    if not word or max_width <= 0:
        return [word] if word else []
    if _token_width(word, is_bold, font_name, font_size) <= max_width:
        return [word]
    chunks: List[str] = []
    cur = ""
    for ch in word:
        candidate = cur + ch
        if not cur or _token_width(candidate, is_bold, font_name, font_size) <= max_width:
            cur = candidate
        else:
            chunks.append(cur)
            cur = ch
    if cur:
        chunks.append(cur)
    return chunks


def _wrap_tokens(
    tokens: List[Tuple[str, bool]],
    font_name: str,
    font_size: float,
    max_width: Optional[float],
) -> List[List[Tuple[str, bool]]]:
    """Wrap logical (word, is_bold) tokens into lines that fit within max_width."""
    if not tokens:
        return []
    if max_width is None or max_width <= 0:
        return [tokens]

    wrapped: List[List[Tuple[str, bool]]] = []
    current_line: List[Tuple[str, bool]] = []
    current_width = 0.0
    space_width = pdfmetrics.stringWidth(" ", font_name, font_size)

    for word, is_bold in tokens:
        word_width = _token_width(word, is_bold, font_name, font_size)
        if word_width > max_width:
            # Flush current line if non-empty, then split oversized token across lines
            # (splitting phrases on whitespace first keeps English parenthetical phrases tidy)
            sub_words = word.split() if " " in word else _split_long_word(word, is_bold, font_name, font_size, max_width)
            for sw in sub_words:
                for piece in _split_long_word(sw, is_bold, font_name, font_size, max_width):
                    pw = _token_width(piece, is_bold, font_name, font_size)
                    cand_w = current_width + space_width + pw if current_line else pw
                    if not current_line or cand_w <= max_width:
                        current_line.append((piece, is_bold))
                        current_width = cand_w
                    else:
                        wrapped.append(current_line)
                        current_line = [(piece, is_bold)]
                        current_width = pw
            continue

        candidate_width = current_width + space_width + word_width if current_line else word_width
        if not current_line or candidate_width <= max_width:
            current_line.append((word, is_bold))
            current_width = candidate_width
        else:
            wrapped.append(current_line)
            current_line = [(word, is_bold)]
            current_width = word_width

    if current_line:
        wrapped.append(current_line)
    return wrapped


_LTR_SPAN_RE = re.compile(
    r"\([A-Za-z0-9][A-Za-z0-9.,:/\-\+%°\s]*[A-Za-z0-9%]\)"
    r"|[A-Za-z0-9][A-Za-z0-9.,:/\-\+%°\s]*[A-Za-z0-9%]"
)


def _isolate_ltr_spans(text: str) -> str:
    """Wrap embedded Latin/numeric+unit spans with LRM so python-bidi preserves their order and parentheses."""
    if not text:
        return ""
    return _LTR_SPAN_RE.sub(lambda m: f"\u200e{m.group(0)}\u200e", text)


def isolate_and_shape_rtl(text: str, base_dir: str = "R") -> str:
    """Reshape Persian/Arabic glyphs and apply bidi with LRM-isolated Latin/numeric spans."""
    if not text:
        return ""
    s = str(text)
    if not _ARABIC_SCRIPT_RE.search(s):
        return s
    if base_dir == "R":
        isolated = _isolate_ltr_spans(s)
        # Keep bullet/pipe separators RTL-contextual so adjacent LTR spans stay in logical RTL order
        isolated = isolated.replace(" • ", "\u200f • \u200f").replace(" | ", "\u200f | \u200f")
    else:
        isolated = s
    reshaped = arabic_reshaper.reshape(isolated)
    return get_display(reshaped, base_dir=base_dir).replace("\u200e", "").replace("\u200f", "")


def _bidi_reorder_line_with_bold(line_tokens: List[Tuple[str, bool]], base_dir: str) -> str:
    """
    Apply Unicode Bidi reordering to a single visual line while preserving
    contiguous <b>...</b> spans and never passing HTML tags into bidi.
    """
    plain_line = " ".join(word for word, _ in line_tokens)
    has_bold = any(is_bold for _, is_bold in line_tokens)
    all_bold = all(is_bold for _, is_bold in line_tokens)

    if not has_bold or all_bold:
        bidi_line = get_display(plain_line, base_dir=base_dir).replace("\u200e", "").replace("\u200f", "")
        escaped = html.escape(bidi_line, quote=False)
        return f"<b>{escaped}</b>" if all_bold else escaped

    # Mixed regular + bold line: track per-character bold flags through bidi reordering
    bold_flags: List[bool] = []
    for idx, (word, is_bold) in enumerate(line_tokens):
        if idx > 0:
            prev_bold = line_tokens[idx - 1][1]
            bold_flags.append(prev_bold and is_bold)
        bold_flags.extend([is_bold] * len(word))

    try:
        from bidi import algorithm as bidi_alg

        storage = bidi_alg.get_empty_storage()
        storage["base_level"] = bidi_alg.PARAGRAPH_LEVELS[base_dir]
        storage["base_dir"] = ("L", "R")[storage["base_level"]]
        bidi_alg.get_embedding_levels(plain_line, storage, False, False)
        if len(storage["chars"]) != len(bold_flags):
            raise ValueError("Bidi storage length mismatch")
        for ch_entry, is_b in zip(storage["chars"], bold_flags):
            ch_entry["bold"] = is_b
        bidi_alg.explicit_embed_and_overrides(storage, False)
        bidi_alg.resolve_weak_types(storage, False)
        bidi_alg.resolve_neutral_types(storage, False)
        bidi_alg.resolve_implicit_levels(storage, False)
        bidi_alg.reorder_resolved_levels(storage, False)
        bidi_alg.apply_mirroring(storage, False)

        out_parts: List[str] = []
        cur_bold = storage["chars"][0].get("bold", False)
        cur_chars: List[str] = []
        for entry in storage["chars"]:
            ch = entry["ch"]
            if ch in ("\u200e", "\u200f"):
                continue
            b_flag = bool(entry.get("bold", False))
            if b_flag != cur_bold:
                chunk = html.escape("".join(cur_chars), quote=False)
                out_parts.append(f"<b>{chunk}</b>" if cur_bold else chunk)
                cur_chars = [ch]
                cur_bold = b_flag
            else:
                cur_chars.append(ch)
        if cur_chars:
            chunk = html.escape("".join(cur_chars), quote=False)
            out_parts.append(f"<b>{chunk}</b>" if cur_bold else chunk)
        return "".join(out_parts)
    except Exception:
        bidi_line = get_display(plain_line, base_dir=base_dir).replace("\u200e", "").replace("\u200f", "")
        return html.escape(bidi_line, quote=False)


def _shape_rtl_html(
    text: str,
    font_name: str = PERSIAN_FONT_NAME,
    font_size: float = 8.5,
    max_width: Optional[float] = None,
    is_html: bool = True,
    base_dir: str = "R",
) -> str:
    """
    Shape and reorder RTL/mixed text for ReportLab Paragraph without reversing multiline order.

    Execution order:
    1. Split on explicit line breaks (<br/> or newline) before bidi reordering.
    2. Parse inline <b>...</b> spans so HTML tags are never fed into get_display().
    3. Apply arabic_reshaper.reshape() in logical word order.
    4. Wrap logical words to max_width using stringWidth() before get_display().
    5. Apply get_display(..., base_dir="R") per wrapped visual line.
    6. Escape XML characters and restore <b>...</b> safely, then join with <br/>.
    """
    if not text:
        return ""

    raw = str(text)
    raw_lines = (
        re.split(r"<br\s*/?>|\r?\n", raw, flags=re.IGNORECASE)
        if is_html
        else re.split(r"\r?\n", raw)
    )

    output_lines: List[str] = []
    for raw_line in raw_lines:
        if not raw_line.strip():
            output_lines.append("")
            continue

        if is_html:
            parts = re.split(r"(</?b>)", raw_line, flags=re.IGNORECASE)
            segments: List[Tuple[str, bool]] = []
            in_bold = False
            for part in parts:
                low = part.lower()
                if low == "<b>":
                    in_bold = True
                elif low == "</b>":
                    in_bold = False
                elif part:
                    segments.append((html.unescape(part), in_bold))
        else:
            segments = [(raw_line, False)]

        tokens: List[Tuple[str, bool]] = []
        for seg_text, is_bold in segments:
            if base_dir == "R" and _ARABIC_SCRIPT_RE.search(seg_text):
                # Keep standalone parenthesized LTR phrases like " (Submersible Pump 3-Phase) "
                # unbreakable across line wraps so BiDi isolates & parens never split.
                # Leave formula expressions (e.g. ceil(...), P = E / (PSH × 0.76)) on the standard path.
                paren_re = re.compile(r"(?:^|(?<=\s))\([A-Za-z0-9][A-Za-z0-9.,:/\-\+%°\s]*[A-Za-z0-9%]\)(?=\s|$)")
                pos = 0
                for m in paren_re.finditer(seg_text):
                    if m.start() > pos:
                        chunk = seg_text[pos:m.start()]
                        isolated = _isolate_ltr_spans(chunk)
                        isolated = isolated.replace(" • ", "\u200f • \u200f").replace(" | ", "\u200f | \u200f")
                        for word in arabic_reshaper.reshape(isolated).split():
                            tokens.append((word, is_bold))
                    tokens.append((f"\u200e{m.group(0)}\u200e", is_bold))
                    pos = m.end()
                if pos < len(seg_text):
                    chunk = seg_text[pos:]
                    isolated = _isolate_ltr_spans(chunk)
                    isolated = isolated.replace(" • ", "\u200f • \u200f").replace(" | ", "\u200f | \u200f")
                    for word in arabic_reshaper.reshape(isolated).split():
                        tokens.append((word, is_bold))
            elif base_dir == "R":
                isolated = _isolate_ltr_spans(seg_text)
                for word in arabic_reshaper.reshape(isolated).split():
                    tokens.append((word, is_bold))
            else:
                reshaped = arabic_reshaper.reshape(seg_text)
                for word in reshaped.split():
                    tokens.append((word, is_bold))

        if not tokens:
            output_lines.append("")
            continue

        for line_tokens in _wrap_tokens(tokens, font_name, font_size, max_width):
            output_lines.append(_bidi_reorder_line_with_bold(line_tokens, base_dir))

    return "<br/>".join(output_lines)


def fa(text: str) -> str:
    """Reshape and reorder Persian/Arabic text for RTL PDF rendering."""
    if not text:
        return ""
    try:
        return _shape_rtl_html(str(text), font_name=PERSIAN_FONT_NAME, font_size=8.5, max_width=None, is_html=True)
    except Exception:
        return str(text)


def _format_text(
    text: str,
    lang: str,
    *,
    font_name: str = PERSIAN_FONT_NAME,
    font_size: float = 8.5,
    max_width: Optional[float] = None,
    is_html: bool = True,
) -> str:
    """Shape text for RTL locales or if dynamic text contains Arabic-script characters."""
    s = str(text or "")
    if not s:
        return ""
    if lang in ("fa", "ar") or _ARABIC_SCRIPT_RE.search(s):
        try:
            return _shape_rtl_html(
                s,
                font_name=font_name,
                font_size=font_size,
                max_width=max_width,
                is_html=is_html,
                base_dir="R" if lang in ("fa", "ar") else "L",
            )
        except Exception:
            return html.escape(s, quote=False) if not is_html else s
    return html.escape(s, quote=False) if not is_html else s


_PDF_STRINGS: Dict[str, Dict[str, str]] = {
    "fa": {
        "title": "ابر انرژی (AbarEnergy) — گزارش محاسبات مهندسی و پیشنهاد سیستم خورشیدی",
        "city_prefix": " | شهر/موقعیت: ",
        "subtitle_brand": "AbarEnergy Solar Engineering Report",
        "date_line": "تاریخ محاسبه: {jalali} هجری شمسی ({greg} میلادی){city} | {brand}",
        "kpi_panels_unit": "عدد",
        "kpi_battery_lbl": "بانک باتری ({bat_kwh} kWh | {bat_v}V)",
        "kpi_panels_lbl": "پنل {panel_power}W ({actual_kw} kW)",
        "kpi_solar_lbl": "توان آرایه ({solar_kw} kW)",
        "kpi_energy_lbl": "مصرف روزانه ({total_kwh} kWh/day)",
        "sec_1": "۱. جدول مصارف و توان تجهیزات الکتریکی (Load Schedule)",
        "col_energy": "انرژی روزانه (Wh/day)",
        "col_hours": "ساعت کارکرد در روز (h)",
        "col_qty": "تعداد",
        "col_power": "توان مصرفی (W)",
        "col_name": "نام وسیله برقی",
        "col_idx": "ردیف",
        "appliance_fallback": "وسیله {idx}",
        "total_row_label": "مجموع کل مصرف روزانه (E)",
        "total_badge": "جمع",
        "sec_2": "۲. محاسبات ظرفیت آرایه پنل خورشیدی (Solar Array Sizing)",
        "lbl_formula": "رابطه مهندسی",
        "val_solar_formula": "<b>فرمول مصوب کارفرما:</b> P = E / (PSH × 0.76)",
        "lbl_total_energy": "انرژی مصرفی کل (E)",
        "lbl_psh": "ساعت اوج تابش روزانه (PSH)",
        "lbl_perf_coeff": "ضریب عملکرد سیستم",
        "val_perf_coeff_note": "ضریب عملکرد مصوب کارفرما",
        "lbl_required_power": "توان آرایه خورشیدی مورد نیاز (P)",
        "lbl_panel_model": "مدل و توان پنل پیشنهادی",
        "lbl_panel_count": "تعداد پنل‌های پیشنهادی",
        "val_panel_count": "<b>{cnt} عدد پنل استاندارد</b> (ceil({sw} / {pp}))",
        "lbl_actual_array": "ظرفیت واقعی آرایه پیشنهادی",
        "lbl_solar_step": "روند محاسبه عددی توان آرایه",
        "step_prefix": "گام محاسبه: ",
        "sec_3": "۳. محاسبات ذخیره‌ساز انرژی و بانک باتری (Battery Sizing)",
        "val_bat_formula": "<b>فرمول مصوب کارفرما:</b> B(Ah) = (1.25 × E × D) / V",
        "lbl_bat_chem": "فناوری و شیمی باتری انتخابی",
        "bat_lithium": "لیتیومی (Lithium)",
        "bat_lead_acid": "سیلد لیداسید (Lead-Acid)",
        "lbl_bat_v": "ولتاژ نامی بانک باتری (V)",
        "val_bat_v_note": "ولتاژ نامی تعیین‌شده بانک باتری",
        "lbl_autonomy": "مدت زمان پشتیبانی مستقل (D)",
        "lbl_bat_coeff": "ضریب ذخیره/ایمنی باتری",
        "val_bat_coeff_note": "ضریب ایمنی مصوب کارفرما",
        "lbl_bat_cap": "ظرفیت آمپرساعت مورد نیاز (B)",
        "val_bat_energy": "انرژی نامی",
        "lbl_bat_step": "روند محاسبه عددی",
        "notice_html": (
            "<b>یادداشت مهندسی و مفروضات محاسباتی:</b><br/>"
            "• مقادیر فوق بر اساس روابط و ضرایب صریح ارائه‌شده توسط کارفرما "
            "(P = E / (PSH × 0.76) و B = (1.25 × E × D) / V) محاسبه شده است.<br/>"
            "• تعداد پنل‌های پیشنهادی با رابطه Panel Count = ceil(P / Panel Rated Power) و بر مبنای پنل مرجع {pp} وات محاسبه گردیده است.<br/>"
            "• انرژی مصرفی بر مبنای کارکرد روزانه (Wh/day) و مدت خودمختاری به صورت روز (Days) فرض شده است.<br/>"
            "• ولتاژ بانک باتری بر اساس دستور کارفرما برای لیتیومی دقیقاً ۴۸ ولت و برای لیداسید ۱۲ ولت اعمال گردیده است.<br/>"
            "• محاسبات زیست‌محیطی (کاهش CO₂ و معادل درختکاری) تا زمان ابلاغ روش‌شناسی رسمی توسط کارفرما از گزارش حذف گردیده است."
        ),
        "footer": "شرکت مهندسی ابر انرژی (AbarEnergy) — طراحی و اجرای نیروگاه‌های خورشیدی و سیستم‌های انرژی تجدیدپذیر",
    },
    "en": {
        "title": "AbarEnergy — Solar Off-Grid Engineering Calculation Report",
        "city_prefix": " | Site/City: ",
        "subtitle_brand": "AbarEnergy Solar Engineering Report",
        "date_line": "Calculated: {greg}{city} | {brand}",
        "kpi_panels_unit": "panels",
        "kpi_battery_lbl": "Battery Bank ({bat_kwh} kWh | {bat_v}V)",
        "kpi_panels_lbl": "{panel_power}W Panel ({actual_kw} kW)",
        "kpi_solar_lbl": "Required Array ({solar_kw} kW)",
        "kpi_energy_lbl": "Daily Load ({total_kwh} kWh/day)",
        "sec_1": "1. Electrical Load Schedule",
        "col_energy": "Daily Energy (Wh/day)",
        "col_hours": "Hours/day (h)",
        "col_qty": "Qty",
        "col_power": "Power (W)",
        "col_name": "Appliance",
        "col_idx": "#",
        "appliance_fallback": "Appliance {idx}",
        "total_row_label": "Total Daily Energy Consumption (E)",
        "total_badge": "Total",
        "sec_2": "2. Solar PV Array Sizing",
        "lbl_formula": "Engineering Formula",
        "val_solar_formula": "<b>Approved Formula:</b> P = E / (PSH × 0.76)",
        "lbl_total_energy": "Total Daily Energy (E)",
        "lbl_psh": "Peak Sun Hours (PSH)",
        "lbl_perf_coeff": "System Performance Factor",
        "val_perf_coeff_note": "Approved performance coefficient",
        "lbl_required_power": "Required Array Power (P)",
        "lbl_panel_model": "Recommended Panel Model",
        "lbl_panel_count": "Recommended Panel Count",
        "val_panel_count": "<b>{cnt} standard panels</b> (ceil({sw} / {pp}))",
        "lbl_actual_array": "Actual Installed Array Capacity",
        "lbl_solar_step": "Numerical Calculation Step",
        "step_prefix": "Calculation: ",
        "sec_3": "3. Battery Storage Sizing",
        "val_bat_formula": "<b>Approved Formula:</b> B(Ah) = (1.25 × E × D) / V",
        "lbl_bat_chem": "Selected Battery Chemistry",
        "bat_lithium": "Lithium (48V)",
        "bat_lead_acid": "Sealed Lead-Acid (12V)",
        "lbl_bat_v": "Nominal Battery Voltage (V)",
        "val_bat_v_note": "Mandatory chemistry nominal voltage",
        "lbl_autonomy": "Autonomy Duration (D)",
        "lbl_bat_coeff": "Battery Safety Factor",
        "val_bat_coeff_note": "Approved safety coefficient",
        "lbl_bat_cap": "Required Battery Capacity (B)",
        "val_bat_energy": "Nominal Energy",
        "lbl_bat_step": "Numerical Calculation Step",
        "notice_html": (
            "<b>Engineering Notes &amp; Assumptions:</b><br/>"
            "• All values above are computed strictly using the approved owner formulas "
            "(P = E / (PSH × 0.76) and B = (1.25 × E × D) / V).<br/>"
            "• Recommended panel count is computed via Panel Count = ceil(P / Panel Rated Power) using a {pp} W reference panel.<br/>"
            "• Energy consumption is modeled on a daily duty cycle (Wh/day) and autonomy duration in days.<br/>"
            "• Nominal battery bank voltage is strictly 48 V for Lithium and 12 V for Lead-Acid.<br/>"
            "• Environmental metrics (CO₂ avoided &amp; tree equivalence) are omitted until official grid factors are approved."
        ),
        "footer": "AbarEnergy Engineering — Solar Power Plants & Renewable Energy Systems",
    },
    "ar": {
        "title": "أبر إنيرجي (AbarEnergy) — تقرير الحسابات الهندسية للنظام الشمسي",
        "city_prefix": " | المدينة/الموقع: ",
        "subtitle_brand": "AbarEnergy Solar Engineering Report",
        "date_line": "تاريخ الحساب: {greg}{city} | {brand}",
        "kpi_panels_unit": "ألواح",
        "kpi_battery_lbl": "بنك البطاريات ({bat_kwh} kWh | {bat_v}V)",
        "kpi_panels_lbl": "لوح {panel_power}W ({actual_kw} kW)",
        "kpi_solar_lbl": "قدرة المصفوفة ({solar_kw} kW)",
        "kpi_energy_lbl": "الاستهلاك اليومي ({total_kwh} kWh/day)",
        "sec_1": "١. جدول الأحمال واستهلاك الأجهزة الكهربائية (Load Schedule)",
        "col_energy": "الطاقة اليومية (Wh/day)",
        "col_hours": "ساعات التشغيل (h)",
        "col_qty": "العدد",
        "col_power": "القدرة (W)",
        "col_name": "اسم الجهاز الكهربائي",
        "col_idx": "م",
        "appliance_fallback": "جهاز {idx}",
        "total_row_label": "إجمالي الاستهلاك اليومي للطاقة (E)",
        "total_badge": "المجموع",
        "sec_2": "٢. حسابات سعة مصفوفة الألواح الشمسية (Solar Array Sizing)",
        "lbl_formula": "المعادلة الهندسية",
        "val_solar_formula": "<b>المعادلة المعتمدة:</b> P = E / (PSH × 0.76)",
        "lbl_total_energy": "إجمالي الطاقة اليومية (E)",
        "lbl_psh": "ساعات ذروة الإشعاع الشمسي (PSH)",
        "lbl_perf_coeff": "معامل أداء النظام",
        "val_perf_coeff_note": "معامل الأداء المعتمد",
        "lbl_required_power": "القدرة المطلوبة للمصفوفة (P)",
        "lbl_panel_model": "طراز وقدرة اللوح المقترح",
        "lbl_panel_count": "عدد الألواح المقترح",
        "val_panel_count": "<b>{cnt} لوح قياسي</b> (ceil({sw} / {pp}))",
        "lbl_actual_array": "السعة الفعلية للمصفوفة المقترحة",
        "lbl_solar_step": "خطوات الحساب الرقمي",
        "step_prefix": "الحساب: ",
        "sec_3": "٣. حسابات تخزين الطاقة وبنك البطاريات (Battery Sizing)",
        "val_bat_formula": "<b>المعادلة المعتمدة:</b> B(Ah) = (1.25 × E × D) / V",
        "lbl_bat_chem": "تقنية ونوع البطارية المختارة",
        "bat_lithium": "ليثيوم (Lithium)",
        "bat_lead_acid": "رصاص حمضي (Lead-Acid)",
        "lbl_bat_v": "الجهد الاسمي لبنك البطاريات (V)",
        "val_bat_v_note": "الجهد الاسمي المعتمد لبنك البطاريات",
        "lbl_autonomy": "مدة الاستقلالية والدعم (D)",
        "lbl_bat_coeff": "معامل الأمان للبطارية",
        "val_bat_coeff_note": "معامل الأمان المعتمد",
        "lbl_bat_cap": "السعة المطلوبة بالأمبير-ساعة (B)",
        "val_bat_energy": "الطاقة الاسمية",
        "lbl_bat_step": "خطوات الحساب الرقمي",
        "notice_html": (
            "<b>ملاحظات هندسية وافتراضات الحساب:</b><br/>"
            "• تم احتساب القيم أعلاه بناءً على المعادلات والمعاملات المعتمدة من صاحب المشروع "
            "(P = E / (PSH × 0.76) و B = (1.25 × E × D) / V).<br/>"
            "• يتم حساب عدد الألواح عبر المعادلة Panel Count = ceil(P / Panel Rated Power) استناداً إلى لوح مرجعي بقدرة {pp} واط.<br/>"
            "• يُفترض استهلاك الطاقة على أساس التشغيل اليومي (Wh/day) ومدة الاستقلالية بالأيام (Days).<br/>"
            "• الجهد الاسمي لبنك البطاريات هو 48 فولت لليثيوم و12 فولت للرصاص الحمضي.<br/>"
            "• تم استبعاد المؤشرات البيئية (خفض CO₂ ومعادل الأشجار) لحين اعتماد المعاملات الرسمية."
        ),
        "footer": "شركة أبر إنيرجي الهندسية (AbarEnergy) — تصميم وتنفيذ محطات الطاقة الشمسية وأنظمة الطاقة المتجددة",
    },
}


def generate_calculation_pdf(calc_data: Dict[str, Any], lang: str = 'fa') -> bytes:
    from apps.calculator.pdf_redesign import generate_redesigned_calculation_pdf
    return generate_redesigned_calculation_pdf(calc_data, lang=lang)
