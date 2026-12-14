"""Glyph table and text-run decoding for parse_floorplans.py."""

import pymupdf


def split_runs(chars, direction, size):
    """Split one PDF text span into visual runs (lines / separated words)."""
    dx, dy = direction
    runs, run = [], []
    for c in chars:
        if run:
            px, py = run[-1][2]
            vx, vy = c[2][0] - px, c[2][1] - py
            along, across = vx * dx + vy * dy, -vx * dy + vy * dx
            pb = run[-1][3]
            advance = abs((pb[2] - pb[0]) * dx + (pb[3] - pb[1]) * dy)
            if abs(across) > 0.5 * size or along < -0.5 * size or along - advance > 1.0 * size:
                runs.append(run)
                run = []
        run.append(c)
    if run:
        runs.append(run)
    return runs


def build_glyph_table(pdfs):
    """(font, gid) -> char, learnt from PDFs whose fonts carry unicode.

    Illustrator exports embed Gotham as Identity-H CID fonts with no ToUnicode; their CIDs are
    the same Gotham glyph ids the ArcGIS exports use, so this table decodes them exactly.
    """
    table = {}
    for f in pdfs:
        doc = pymupdf.open(f)
        if "ArcGIS" not in (doc.metadata.get("creator") or ""):
            continue  # Word/Illustrator subsets renumber glyphs; only ArcGIS keeps Gotham GIDs
        for page in doc:
            for t in page.get_texttrace():
                for c in t["chars"]:
                    if c[0] != 0xFFFD and c[1] >= 0:
                        table.setdefault((t["font"], c[1]), chr(c[0]))
                        if t["font"].startswith("Gotham"):
                            table.setdefault(("Gotham", c[1]), chr(c[0]))
    return table


def decode(c, font, table):
    if c[0] != 0xFFFD:
        return chr(c[0])
    return table.get((font, c[1])) or table.get(("Gotham", c[1]) if font.startswith("Gotham") else None, "�")
