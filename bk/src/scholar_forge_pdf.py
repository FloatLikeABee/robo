"""
ScholarForge — export composed markdown to PDF.
"""
from __future__ import annotations

import html
import logging
import os
import re
import uuid
from dataclasses import dataclass
from pathlib import Path
from typing import Optional, Tuple

from .config import settings

logger = logging.getLogger(__name__)

_MAX_TOKEN_LEN = 120
_INK = "#1c1612"
_QUIET = "#5c5348"
_HIGHLIGHT = "#f3e2c2"
_DISPLAY = "ArticleDisplay"
_TEXT = "ArticleText"
_FALLBACK = "ArticleFallback"
_CITE_RE = re.compile(
    r"\((?:[^()]{0,90}?\d{4}[a-z]?)(?:;\s*[^()]{0,70}?\d{4}[a-z]?){0,6}\)"
)
_NAME_LABELS = {"author", "co-author", "co-authors"}
_QUIET_LABELS = {
    "affiliation",
    "citation style",
    "co-supervisor",
    "degree",
    "degree awarded",
    "degree program",
    "department",
    "email",
    "faculty",
    "faculty / school",
    "keywords",
    "language",
    "location",
    "student id",
    "submission date",
    "supervisor",
    "university",
    "university / institution",
}
_REFERENCE_HEADINGS = {"references", "bibliography", "works cited"}


def _output_dir() -> str:
    path = os.path.join(settings.data_directory, settings.scholar_forge_output_dir)
    os.makedirs(path, exist_ok=True)
    return path


def _fonts_dir() -> Path:
    return Path(settings.data_directory) / "fonts"


@dataclass(frozen=True)
class _Face:
    regular: Path
    bold: Path
    italic: Path
    bold_italic: Path
    # Index of regular, bold, italic, bold-italic inside a .ttc. None for .ttf.
    collection: Optional[Tuple[int, int, int, int]] = None


def _ttc(path: str, indexes: Tuple[int, int, int, int]) -> Optional[_Face]:
    file = Path(path)
    if not file.is_file():
        return None
    return _Face(file, file, file, file, indexes)


def _quad(regular: str, bold: str, italic: str, bold_italic: str) -> Optional[_Face]:
    paths = [Path(regular), Path(bold), Path(italic), Path(bold_italic)]
    if not paths[0].is_file():
        return None
    resolved = [path if path.is_file() else paths[0] for path in paths]
    return _Face(resolved[0], resolved[1], resolved[2], resolved[3])


def _dejavu_quad(name: str) -> Optional[_Face]:
    roots = [
        _fonts_dir(),
        Path("/usr/share/fonts/truetype/dejavu"),
        Path("/usr/share/fonts/dejavu"),
    ]
    for root in roots:
        face = _quad(
            str(root / f"{name}.ttf"),
            str(root / f"{name}-Bold.ttf"),
            str(root / f"{name}-Italic.ttf"),
            str(root / f"{name}-BoldItalic.ttf"),
        )
        if face:
            return face
    return None


def _display_face() -> Optional[_Face]:
    mac = "/System/Library/Fonts/Supplemental"
    return _ttc(f"{mac}/Iowan Old Style.ttc", (0, 1, 2, 3)) or _ttc(
        f"{mac}/Baskerville.ttc", (0, 1, 2, 3)
    )


def _text_face() -> Optional[_Face]:
    mac = "/System/Library/Fonts/Supplemental"
    return (
        _ttc(f"{mac}/Charter.ttc", (0, 3, 1, 2))
        or _quad(
            f"{mac}/Georgia.ttf",
            f"{mac}/Georgia Bold.ttf",
            f"{mac}/Georgia Italic.ttf",
            f"{mac}/Georgia Bold Italic.ttf",
        )
        or _quad(
            f"{mac}/Times New Roman.ttf",
            f"{mac}/Times New Roman Bold.ttf",
            f"{mac}/Times New Roman Italic.ttf",
            f"{mac}/Times New Roman Bold Italic.ttf",
        )
        or _dejavu_quad("DejaVuSerif")
        or _dejavu_quad("DejaVuSans")
    )


def _fallback_font() -> Optional[Path]:
    fonts = _fonts_dir()
    candidates = [
        fonts / "DejaVuSans.ttf",
        Path("/System/Library/Fonts/Supplemental/Arial Unicode.ttf"),
        Path("/Library/Fonts/Arial Unicode.ttf"),
        Path("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"),
        Path("/usr/share/fonts/dejavu/DejaVuSans.ttf"),
        Path("C:/Windows/Fonts/arial.ttf"),
    ]
    for path in candidates:
        if path.is_file():
            return path
    return None


def _sanitize_filename(title: str) -> str:
    safe = re.sub(r"[^\w\s-]", "", title or "document").strip().replace(" ", "_")
    return (safe[:60] or "scholar_forge")[:60]


def _break_long_tokens(text: str, max_len: int = _MAX_TOKEN_LEN) -> str:
    """Insert wrap points in URLs so a line can break inside a long token."""
    parts: list[str] = []
    for token in re.split(r"(\s+)", text):
        if len(token) <= max_len or token.isspace():
            parts.append(token)
            continue
        chunk = token
        while len(chunk) > max_len:
            parts.append(chunk[:max_len])
            parts.append("\u200b")
            chunk = chunk[max_len:]
        parts.append(chunk)
    return "".join(parts)


def _inline_html(text: str) -> str:
    """A marked point stays bold. A citation is smaller and quieter than the sentence."""
    safe = html.escape(_break_long_tokens(text))
    safe = _CITE_RE.sub(
        lambda match: f'<font color="{_QUIET}" size="8.5">{match.group(0)}</font>',
        safe,
    )
    safe = re.sub(r"\*\*(.+?)\*\*", r"<b>\1</b>", safe)
    safe = re.sub(r"(?<!\*)\*(?!\*)(.+?)\*(?!\*)", r"<i>\1</i>", safe)
    safe = re.sub(r"`(.+?)`", r"<code>\1</code>", safe)
    return safe


_CLAIM = re.compile(r"\b(argues|shows|means|must|therefore)\b", re.I)


def _emphasize_point(markup: str) -> str:
    """Bold the sentence that carries a paragraph, when the writer did not mark one."""
    if "<b>" in markup:
        return markup
    parts = re.split(r"(?<=[.!?])\s+", markup)
    if len(parts) < 2:
        return markup
    ranked = []
    for index, part in enumerate(parts):
        visible = re.sub(r"<[^>]+>", "", part).strip()
        if 40 <= len(visible) <= 180:
            ranked.append((0 if _CLAIM.search(visible) else 1, len(visible), index))
    if not ranked:
        return markup
    _, _, index = min(ranked)
    parts[index] = f"<b>{parts[index]}</b>"
    return " ".join(parts)


def _meta_line(stripped: str) -> Optional[Tuple[str, str]]:
    plain = stripped.replace("**", "").strip()
    match = re.match(r"^([^:]{1,40}):\s+(.+)$", plain)
    if not match:
        return None
    label = match.group(1).strip().lower()
    if label not in _NAME_LABELS and label not in _QUIET_LABELS:
        return None
    kind = "name" if label in _NAME_LABELS else "quiet"
    return kind, match.group(2).strip()


def article_markdown_to_html(markdown_text: str, display: str) -> str:
    """Article HTML: display face for titles, text face for prose, quiet references."""
    names: list[str] = []
    quiet: list[str] = []
    blocks: list[str] = []
    mode = "front"
    lead = False
    in_code = False
    code_lines: list[str] = []
    list_items: list[str] = []

    def flush_list() -> None:
        nonlocal list_items
        if not list_items:
            return
        items = "".join(f"<li>{item}</li>" for item in list_items)
        blocks.append(f"<ul>{items}</ul>")
        list_items = []

    def flush_code() -> None:
        nonlocal code_lines
        if not code_lines:
            return
        blocks.append(f"<pre>{html.escape(chr(10).join(code_lines))}</pre>")
        code_lines = []

    def add_paragraph(raw: str) -> None:
        nonlocal lead
        flush_list()
        markup = _inline_html(raw)
        if mode == "references":
            blocks.append(
                f'<p style="line-height:1.35"><font color="{_QUIET}" size="9">{markup}</font></p>'
            )
            return
        if mode == "abstract":
            blocks.append(f'<blockquote style="line-height:1.4">{markup}</blockquote>')
            return
        if len(raw) < 220 and raw.count(".") <= 2:
            blocks.append(
                f'<p style="line-height:1.35"><font face="{display}" size="13"><i>{markup}</i></font></p>'
            )
            lead = False
            return
        if lead:
            blocks.append(
                f'<p style="line-height:1.4"><font size="12.5">{_emphasize_point(markup)}</font></p>'
            )
            lead = False
            return
        blocks.append(f'<p style="line-height:1.4">{markup}</p>')

    for line in (markdown_text or "").splitlines():
        stripped = line.rstrip()
        if stripped.startswith("```"):
            if in_code:
                flush_code()
                in_code = False
            else:
                flush_list()
                in_code = True
            continue
        if in_code:
            code_lines.append(stripped)
            continue
        if not stripped:
            flush_list()
            continue
        if stripped.startswith("# "):
            flush_list()
            blocks.append(f"<h1>{html.escape(stripped[2:].strip())}</h1>")
            mode = "front"
            continue
        if stripped.startswith("## ") or stripped.startswith("### "):
            flush_list()
            level = 3 if stripped.startswith("### ") else 2
            title = stripped[level + 1 :].strip()
            heading = title.lower().rstrip(".")
            if heading in _REFERENCE_HEADINGS:
                mode = "references"
                lead = False
                blocks.append("<hr>")
                blocks.append(
                    f'<p style="line-height:1.3"><font face="{display}" color="{_QUIET}" size="11">'
                    f"{html.escape(title)}</font></p>"
                )
                continue
            tag = "h3" if level == 3 else "h2"
            blocks.append(f"<{tag}>{html.escape(title)}</{tag}>")
            mode = "abstract" if heading == "abstract" else "body"
            lead = mode == "body"
            continue
        if stripped == "---":
            flush_list()
            _emit_bylines(blocks, names, quiet, display)
            names = []
            quiet = []
            mode = "body"
            continue
        if mode == "front":
            meta = _meta_line(stripped)
            if meta:
                (names if meta[0] == "name" else quiet).append(meta[1])
                continue
            if names or quiet:
                mode = "body"
        if stripped.startswith("- ") or stripped.startswith("* "):
            list_items.append(_inline_html(stripped[2:].strip()))
            continue
        add_paragraph(stripped.strip())

    flush_list()
    flush_code()
    if names or quiet:
        at = 1 if blocks else 0
        byline: list[str] = []
        _emit_bylines(byline, names, quiet, display)
        for offset, piece in enumerate(byline):
            blocks.insert(at + offset, piece)
    return "\n".join(blocks)


def _emit_bylines(blocks: list[str], names: list[str], quiet: list[str], display: str) -> None:
    if names:
        blocks.append(
            f'<p style="line-height:1.3"><font face="{display}" size="12"><i>'
            f"{html.escape(' · '.join(names))}</i></font></p>"
        )
    if quiet:
        blocks.append(
            f'<p style="line-height:1.3"><font color="{_QUIET}" size="9">'
            f"{html.escape(' · '.join(quiet))}</font></p>"
        )


def _register_face(pdf: object, family: str, face: _Face) -> None:
    styles = (
        ("", face.regular, 0),
        ("B", face.bold, 1),
        ("I", face.italic, 2),
        ("BI", face.bold_italic, 3),
    )
    indexes = face.collection or (0, 0, 0, 0)
    for style, path, slot in styles:
        kwargs = {}
        if path.suffix.lower() == ".ttc":
            kwargs["collection_font_number"] = indexes[slot]
        pdf.add_font(family, style, fname=str(path), **kwargs)  # type: ignore[attr-defined]


class _ScholarForgePDF:
    def __init__(self) -> None:
        try:
            from fpdf import FPDF
            from fpdf.fonts import FontFace, TextStyle
        except ImportError as e:
            raise RuntimeError(
                "PDF export requires fpdf2. Install with: pip install fpdf2"
            ) from e

        text = _text_face()
        if text is None:
            raise RuntimeError(
                "No PDF text font found. Install DejaVu Serif or DejaVu Sans into "
                f"{_fonts_dir()}."
            )
        display = _display_face() or text
        self.display = _DISPLAY
        self.text = _TEXT
        self.pdf = FPDF()
        self.pdf.set_auto_page_break(auto=True, margin=18)
        self.pdf.set_margins(18, 16, 18)
        self.pdf.add_page()
        _register_face(self.pdf, _TEXT, text)
        _register_face(self.pdf, _DISPLAY, display)
        fallback = _fallback_font()
        if fallback is not None:
            for style in ("", "B", "I", "BI"):
                self.pdf.add_font(_FALLBACK, style, fname=str(fallback))
            self.pdf.set_fallback_fonts([_FALLBACK], exact_match=False)
        self.pdf.set_font(_TEXT, size=11)
        self.pdf.set_text_color(28, 22, 18)
        self.pdf.set_draw_color(92, 83, 72)
        self._tag_styles = {
            "h1": TextStyle(
                font_family=_DISPLAY, font_style="B", font_size_pt=22,
                color=_INK, t_margin=1, b_margin=1,
            ),
            "h2": TextStyle(
                font_family=_DISPLAY, font_style="B", font_size_pt=15,
                color=_INK, t_margin=8, b_margin=2,
            ),
            "h3": TextStyle(
                font_family=_DISPLAY, font_style="B", font_size_pt=12.5,
                color=_INK, t_margin=6, b_margin=1,
            ),
            "p": TextStyle(font_family=_TEXT, font_size_pt=11, color=_INK, t_margin=1.5, b_margin=1.5),
            "blockquote": TextStyle(
                font_family=_TEXT, font_style="I", font_size_pt=11,
                color="#3a332c", t_margin=1, b_margin=2,
            ),
            "b": FontFace(family=_TEXT, emphasis="BOLD", fill_color=_HIGHLIGHT),
            "strong": FontFace(family=_TEXT, emphasis="BOLD", fill_color=_HIGHLIGHT),
            "i": FontFace(family=_TEXT, emphasis="ITALICS"),
            "em": FontFace(family=_TEXT, emphasis="ITALICS"),
            "li": TextStyle(font_family=_TEXT, font_size_pt=11, color=_INK, t_margin=0.6),
            "pre": TextStyle(font_family=_TEXT, font_size_pt=9, color=_INK, t_margin=2, b_margin=2),
            "code": FontFace(family=_TEXT, size_pt=9),
        }

    def write_markdown(self, markdown_text: str) -> None:
        html_doc = article_markdown_to_html(markdown_text or "", self.display)
        self.pdf.write_html(html_doc, tag_styles=self._tag_styles)

    def save(self, pdf_path: str) -> None:
        self.pdf.output(pdf_path)


def markdown_to_pdf(markdown_text: str, title: str) -> tuple[str, str]:
    """
    Convert markdown-ish text to PDF.
    Returns (file_id, display_filename).
    """
    file_id = str(uuid.uuid4())
    out_dir = _output_dir()
    pdf_path = os.path.join(out_dir, f"{file_id}.pdf")
    display_name = f"{_sanitize_filename(title)}_{file_id[:8]}.pdf"

    writer = _ScholarForgePDF()
    writer.write_markdown(markdown_text)
    writer.save(pdf_path)
    logger.info("ScholarForge PDF saved: %s", pdf_path)
    return file_id, display_name


def save_markdown(markdown_text: str, title: str) -> tuple[str, str]:
    """Save markdown source alongside PDF."""
    file_id = str(uuid.uuid4())
    out_dir = _output_dir()
    md_path = os.path.join(out_dir, f"{file_id}.md")
    display_name = f"{_sanitize_filename(title)}_{file_id[:8]}.md"
    with open(md_path, "w", encoding="utf-8") as f:
        f.write(markdown_text)
    return file_id, display_name


def get_output_path(file_id: str, ext: str) -> Optional[str]:
    fid = file_id.lower().strip()
    if not re.match(r"^[0-9a-f-]{36}$", fid):
        return None
    path = os.path.join(_output_dir(), f"{fid}.{ext.lstrip('.')}")
    return path if os.path.isfile(path) else None


def export_pdf_from_markdown_id(markdown_id: str, title: str) -> tuple[str, str]:
    """Build PDF from an existing ScholarForge markdown output file."""
    md_path = get_output_path(markdown_id, "md")
    if not md_path:
        raise FileNotFoundError(f"Markdown output not found: {markdown_id}")
    with open(md_path, encoding="utf-8") as f:
        body = f.read()
    return markdown_to_pdf(body, title)
