"""Kinds of models/_details (build_details.py) for the northwest of campus: banner_pair (on the road lights of Collegiate Boulevard),
sign_box (two-sided board on the grass), sign_gate (name wall at 32 Avenue). Seen from above only: refpack/northwest.md.
Each draw(P) as in models/_tools/PROPS.md."""

import propshapes as ps
from props_lamps import ORANGE, hexlook

CLOTH, BAND, BRACKET = hexlook(ORANGE[1]), hexlook("F3C9B4"), hexlook("232425")
PANEL, POST = hexlook("E9E9E4"), hexlook("8D9091")
SLAB, EDGE, FOOT = hexlook("35393A"), hexlook("C8352C"), ("concrete", (0.9, 0.9, 0.88))


def banner_pair(P):
    """Two orange banners 0.85 x 2.2 m, one on each side of a road light's pole (the lamp is its own prop) with a pale band; `up` is the height of its foot."""
    for s in (-1, 1):
        x0, x1 = sorted((s * 0.14, s * 0.99))
        ps.box(P.lo, x0, x1, -0.012, 0.012, 0, 2.23, CLOTH, bottom=True)
        ps.box(P.md, x0, x1, -0.016, 0.016, 0.95, 1.25, BAND, bottom=True)
        for z in (0, 2.22):
            ps.box(P.md, *sorted((s * 0.06, s * 1.02)), -0.02, 0.02, z, z + 0.04, BRACKET, bottom=True)


def sign_box(P):
    """Two blank white panels 2.4 x 1.3 m back to back 1.05 m apart, 0.6 m over the grass on four posts."""
    for s in (-1, 1):
        y0, y1 = sorted((s * 0.49, s * 0.56))
        ps.box(P.lo, -1.2, 1.2, y0, y1, 0.6, 1.9, PANEL, bottom=True)
        for x in (-1.12, 1.12):
            ps.box(P.md, x - 0.05, x + 0.05, s * 0.44 - 0.05, s * 0.44 + 0.05, 0, 1.86, POST)
    ps.box(P.lo_only, -0.1, 0.1, -0.1, 0.1, 0, 1.8, POST)
    for x in (-1.12, 1.12):
        ps.box(P.md, x - 0.03, x + 0.03, -0.42, 0.42, 1.78, 1.86, POST, bottom=True)


def sign_gate(P):
    """Name wall 7.4 x 0.5 x 2.1 m as at the south entrance: two charcoal slabs with red edges and a pale seam between them, on a concrete foot."""
    ps.box(P.md, -3.6, 3.6, -0.2, 0.2, 0, 0.2, FOOT)
    ps.box(P.lo_only, -3.7, 3.7, -0.24, 0.24, 0, 2.06, EDGE)
    for s in (-1, 1):
        ps.box(P.md, -3.7, 3.7, *sorted((s * 0.05, s * 0.24)), 0.18, 2.06, EDGE, bottom=True)
        ps.box(P.lo, -3.66, 3.66, *sorted((s * 0.23, s * 0.255)), 0.22, 2.02, SLAB)
    ps.box(P.md, -3.68, 3.68, -0.05, 0.05, 0.2, 2.02, PANEL)


KINDS = {"banner_pair": banner_pair, "sign_box": sign_box, "sign_gate": sign_gate}
