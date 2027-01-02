"""Kinds of models/_details (build_details.py) a second check of x 100..560 found missing in EEEL's yard: dock_lifts and
bin_orange. Seen in the City aerials of Sep 2026 and 2025; heights from their shadows. Each draw(P) as in
models/_tools/PROPS.md."""

import propshapes as ps
from props_lamps import hexlook

PLATE, SEAM, YELLOW, YELLOW_DK = hexlook("5C6166"), hexlook("34383B"), hexlook("DDB84A"), hexlook("B8953A")
RAIL = hexlook("4A4E51")
ORANGE, ORANGE_DK = hexlook("DD9A3C"), hexlook("B97B2B")


def dock_lifts(P):
    """Loading dock 6.5 x 3 m: two steel lift plates edged in yellow, yellow steps between them, rails behind and at both ends."""
    for x in (-1.75, 1.65):
        ps.box(P.lo_only, x - 0.9, x + 0.9, -1.25, 0.6, 0, 0.16, PLATE)
        ps.box(P.md, x - 0.95, x + 0.95, -1.3, 0.75, 0, 0.12, YELLOW)
        ps.box(P.md, x - 0.8, x + 0.8, -1.15, 0.45, 0.12, 0.16, PLATE)
        ps.box(P.hi, x - 0.015, x + 0.015, -1.15, 0.45, 0.16, 0.165, SEAM)
    for k in range(5):
        ps.box(P.md, -0.6, 0.5, -1.45 + 0.42 * k, -1.03 + 0.42 * k, 0, 0.1 + 0.09 * k, YELLOW if k % 2 else YELLOW_DK)
    ps.box(P.lo_only, -0.6, 0.5, -1.45, 0.65, 0, 0.3, YELLOW)
    for z in (0.55, 1.08):
        ps.box(P.md, -3.2, 3.2, 1.0, 1.05, z, z + 0.05, RAIL)
        for s in (-1, 1):
            ps.box(P.md, *sorted((s * 3.15, s * 3.2)), -1.45, 1.0, z, z + 0.05, RAIL)
    for x in (-3.175, -0.7, 0.6, 3.175):
        ps.box(P.hi, x - 0.03, x + 0.03, 1.0, 1.06, 0, 1.1, RAIL)
    for s in (-1, 1):
        ps.box(P.hi, *sorted((s * 3.15, s * 3.21)), -1.45, -1.39, 0, 1.1, RAIL)


def bin_orange(P):
    """Orange storage bin 0.9 x 1.05 x 0.85 m, its lid sloping to the front."""
    sq = lambda w, d, zf, zb: [(-w, -d, zf), (w, -d, zf), (w, d, zb), (-w, d, zb)]
    ps.solid(P.lo, [sq(0.41, 0.48, 0, 0), sq(0.44, 0.5, 0.66, 0.76)], ORANGE_DK, (False, False))
    ps.solid(P.lo, [sq(0.46, 0.53, 0.65, 0.75), sq(0.46, 0.53, 0.75, 0.87)], ORANGE, (True, True))


KINDS = {f.__name__: f for f in (dock_lifts, bin_orange)}
PIVOTS = ()
