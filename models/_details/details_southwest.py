"""Kinds of models/_details (build_details.py) for the south-west of campus: vent_vault, plant_box. Seen: refpack/southwest.md.
Each draw(P) as in models/_tools/PROPS.md."""

import propshapes as ps
from details_centre import CONC
from propparts import BLACK_DK, GALV
from props_lamps import hexlook

CASE, CASE_DK = hexlook("D2D3CF"), hexlook("B4B6B3")
SLAB = hexlook("B3ABA0")


def vent_vault(P):
    """Roof of an underground room, 5.4 x 6.8 m: a concrete slab 0.35 m over the lawn, with a strip of steel grating across each end (Y)."""
    X, Y, H = 2.7, 3.4, 0.35
    ps.box(P.lo, -X, X, -Y, Y, 0, H, SLAB)
    for y in (-2.9, 2.9):
        ps.box(P.lo, -2.5, 2.5, y - 0.38, y + 0.38, H, H + 0.01, BLACK_DK)
        for k in range(9):                                         # frame bars between the grating panels
            x = -2.5 + k * 0.625
            ps.box(P.hi if k % 2 else P.md, x - 0.03, x + 0.03, y - 0.38, y + 0.38, H + 0.01, H + 0.03, GALV)
        for j in range(5):
            v = y - 0.3 + j * 0.15
            ps.box(P.hi, -2.5, 2.5, v - 0.015, v + 0.015, H + 0.01, H + 0.025, GALV)


def plant_box(P):
    """Pale steel plant enclosure 2.6 x 4.6 m and 2.4 m high on a kerbed pad, long side along Y: seamed roof, louvred front, one stub vent."""
    X, Y, H = 1.3, 2.3, 2.4
    ps.box(P.lo, -1.75, 1.75, -2.9, 2.9, 0, 0.12, CONC)
    ps.box(P.lo, -X, X, -Y, Y, 0.12, H, CASE)
    ps.box(P.md, -X - 0.05, X + 0.05, -Y - 0.05, Y + 0.05, H - 0.08, H + 0.02, CASE, bottom=True)
    for y in (-1.15, 0, 1.15):                                     # roof seams
        ps.box(P.md, -X, X, y - 0.03, y + 0.03, H + 0.02, H + 0.05, CASE_DK)
    ps.box(P.md, -0.9, 0.9, -Y - 0.02, -Y, 0.5, 1.9, CASE_DK)
    for k in range(6):
        ps.box(P.hi, -0.85, 0.85, -Y - 0.04, -Y - 0.02, 0.6 + k * 0.22, 0.68 + k * 0.22, BLACK_DK)
    ps.box(P.md, -0.14, 0.14, -0.7, -0.42, H + 0.02, H + 0.3, BLACK_DK)


KINDS = {"vent_vault": vent_vault, "plant_box": plant_box}
PIVOTS = ()
