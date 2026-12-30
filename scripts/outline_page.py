"""A course outline's PDF as its lines and tables from top to bottom, for outline_sections.py. Reads the file's bytes, writes nothing.

- Line: a line of text outside a table. A footnote's number, printed raised or small, stands in marks: "Lab Exam ‹3›"
- Table: rows of cells, each cell its text on one line. A table that goes on after a page break is two Tables: only who reads it knows
  which belong together
"""
import re
from typing import NamedTuple

import pymupdf

RAISED, BOLD = 1, 16  # bits of a span's flags; RAISED is also set on plain text in some rows, so size counts too
PLAIN = pymupdf.TEXTFLAGS_RAWDICT & ~pymupdf.TEXT_PRESERVE_LIGATURES  # "fi", not one letter for both
FOOT = 740  # below it stand the page's number and the day the file was made; a page is 792 high
TOP = 60  # above it a table's edges come from the page before
LARGEST = 30  # points; the words WORKING DRAFT lie across some pages in larger letters


class Line(NamedTuple):
    text: str
    x: float
    y: float
    bold: bool
    size: float
    page: int


class Table(NamedTuple):
    rows: list
    y: float
    page: int


class Char(NamedTuple):
    c: str
    box: tuple
    flags: int
    size: float

    @property
    def middle(self):
        return (self.box[0] + self.box[2]) / 2, (self.box[1] + self.box[3]) / 2


def join(lines):
    """Lines of one paragraph or cell as one. A line that ends inside a word or an address goes on without a space."""
    text = ""
    for line in lines:
        glued = re.search(r"\w-$|https?://\S*/$", text)
        text += line if glued or not text else " " + line
    return " ".join(text.split())


def words(chars, cell=0):
    """Characters of one line as text, its raised numbers in marks. cell: the size of the largest letters around a line that is only a number."""
    ink = [c for c in chars if c.c.strip()]
    size, out, inside = max([c.size for c in ink] + [cell] * all(c.c.isdigit() for c in ink), default=0), "", False
    for c in chars:
        first = not out.strip("‹0123456789 ")  # the number of a note under a table is small, not raised
        raised = c.c.isalnum() and (bool(c.flags & RAISED) and c.size < 0.9 * size or first and c.c.isdigit() and c.size < size - 0.9)
        if raised != inside and (raised or c.c != " "):
            out += "‹" if raised else "›"
            inside = raised
        out += c.c
    return " ".join((out + "›" * inside).replace(" ›", "› ").split())


def plain(text):
    """Text without the marks: "1st", and "10^2" for a raised number."""
    return re.sub(r"(?<=\S)‹(\d+)›", r"^\1", text).replace("‹", "").replace("›", "")


def unnumbered(text):
    """Text without its footnotes' numbers."""
    return plain(re.sub(r"\s*‹\d+›", "", text))


def within(at, box):
    return box[0] <= at[0] < box[2] and box[1] <= at[1] < box[3]


def closed(rows):
    """The cells of each row, with those the search left out because a line of theirs is missing: as wide as their column, as high as their row."""
    columns = [next((r[n] for r in rows if r[n]), None) for n in range(len(rows[0]))]
    out = []
    for row in rows:
        top, bottom = min(c[1] for c in row if c), max(c[3] for c in row if c)
        made = [(k[0], top, k[2], bottom) if k and not c else c for c, k in zip(row, columns)]
        # one that a wider cell of the row covers was never there
        out.append([m if c or not m or not any(within(((m[0] + m[2]) / 2, (top + bottom) / 2), o) for o in row if o) else None for c, m in zip(row, made)])
    return out


def cells(table, lines):
    """The rows of a found table. A cell drawn over others keeps only the characters that are in no smaller one."""
    found = closed([r.cells for r in table.rows])
    boxes = sorted((c for r in found for c in r if c), key=lambda b: (b[2] - b[0]) * (b[3] - b[1]))
    held = {b: {} for b in boxes}
    for char in sorted((c for line in lines for c in line), key=lambda c: -c.size):  # a raised number after the line it belongs to
        box = next((b for b in boxes if within(char.middle, b)), None)
        if box:  # pieces that stand side by side are one line
            rows = held[box]
            at = next((y for y in rows if abs(y - char.box[3]) < 3 or y - rows[y][0].size < char.middle[1] < y), char.box[3])
            rows.setdefault(at, []).append(char)
    largest = {b: max((c.size for row in rows.values() for c in row), default=0) for b, rows in held.items()}
    text = {b: join(words(sorted(rows[y], key=lambda c: c.box[0]), largest[b]) for y in sorted(rows)) for b, rows in held.items()}
    return [[text[c] if c else "" for c in r] for r in found]


def open_top(page):
    """The line missing over a table that goes on from the page before: its columns' edges start at the top of the page and nothing closes them."""
    lines = [i[1:3] for d in page.get_drawings() for i in d["items"] if i[0] == "l"]
    top = min((min(a.y, b.y) for a, b in lines if abs(a.x - b.x) < 1), default=TOP)
    ends = [a.x for a, b in lines if abs(a.x - b.x) < 1 and abs(min(a.y, b.y) - top) < 1]
    if top >= TOP or max(ends) - min(ends) < 100 or any(abs(a.y - top) < 1 and abs(b.y - top) < 1 for a, b in lines):
        return []
    return [((min(ends), top), (max(ends), top))]


def read(pdf):
    """[Line | Table] of a PDF's bytes."""
    out = []
    with pymupdf.open(stream=pdf, filetype="pdf") as doc:
        for number, page in enumerate(doc):
            lines = [[Char(c["c"], c["bbox"], s["flags"], s["size"]) for s in line["spans"] if s["size"] < LARGEST for c in s["chars"]]
                     for block in page.get_text("rawdict", flags=PLAIN)["blocks"] for line in block.get("lines", [])]
            found = page.find_tables(add_lines=open_top(page)).tables
            items = [Table(cells(t, lines), t.bbox[1], number) for t in found]
            for line in lines:
                ink = [c for c in line if c.c.strip()]
                if ink and ink[0].box[1] < FOOT and not any(within(ink[0].middle, t.bbox) for t in found):
                    items.append(Line(words(line), ink[0].box[0], ink[0].box[1], all(c.flags & BOLD for c in ink), max(c.size for c in ink), number))
            out += sorted(items, key=lambda i: i.y)
    return out
