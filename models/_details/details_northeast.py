"""Kinds of models/_details (build_details.py) for the roofs of EEEL and Science A: roof_cooler, roof_box. Sizes read from the City aerial of
Sep 2026, refpack/northeast.md. Each draw(P) as in models/_tools/PROPS.md."""

import propshapes as ps
from propparts import GALV, disc, smooth
from props_lamps import hexlook

CASE, CASE_DK, DARK, FAN = hexlook("A3A8AA"), hexlook("7D8385"), hexlook("3A3E40"), hexlook("C4C9CB")
PALE, PALE_DK, LID = hexlook("CFCCC0"), hexlook("A9A69B"), hexlook("DEDCD3")


def roof_cooler(P):
    """Cooler 5 x 2.6 x 1.6 m on six feet: louvred sides, two fans 1.9 m across in raised rings on top, one beside the other along X."""
    ps.box(P.lo_only, -2.5, 2.5, -1.3, 1.3, 0, 1.35, CASE)
    ps.box(P.md, -2.5, 2.5, -1.3, 1.3, 0.25, 1.35, CASE, bottom=True)
    for x in (-2.3, 0, 2.3):
        for y in (-1.15, 1.15):
            ps.box(P.md, x - 0.08, x + 0.08, y - 0.08, y + 0.08, 0, 0.26, CASE_DK)
    for y, s in ((-1.3, -1), (1.3, 1)):
        q = [(-2.5, y, 0.25), (2.5, y, 0.25), (2.5, y, 1.35), (-2.5, y, 1.35)]
        q = q if s < 0 else [q[1], q[0], q[3], q[2]]
        for u in (0.03, 0.52):
            ps.patch(P.lo, q, u, u + 0.45, 0.12, 0.88, DARK)
            for k in range(5):
                ps.patch(P.hi, q, u + 0.01, u + 0.44, 0.18 + k * 0.14, 0.23 + k * 0.14, CASE_DK, off=0.008)
    for x in (-1.22, 1.22):
        disc(P.lo_only, (x, 0, 1.36), 0.95, 8, DARK, v=(0, 1, 0))
        ps.cyl(P.md_only, x, 0, [(1.0, 1.34), (0.95, 1.6)], FAN, n=12, caps=(False, False))
        disc(P.md_only, (x, 0, 1.56), 0.94, 12, DARK, v=(0, 1, 0))
        with smooth(P.hi):
            ps.cyl(P.hi, x, 0, [(1.02, 1.34), (0.95, 1.6)], FAN, n=20, caps=(False, False))
        disc(P.hi, (x, 0, 1.5), 0.95, 20, DARK, v=(0, 1, 0))
        for dx, dy in ((0.93, 0.05), (0.05, 0.93)):
            ps.box(P.hi, x - dx, x + dx, -dy, dy, 1.52, 1.56, GALV)
        disc(P.hi, (x, 0, 1.58), 0.2, 10, CASE, v=(0, 1, 0))


def roof_box(P):
    """Pale sheet-metal box 1 m each way, 0.9 m high, with a louvre in front and a lid that stands out a little."""
    ps.box(P.lo, -0.47, 0.47, -0.47, 0.47, 0, 0.84, PALE)
    ps.box(P.lo, -0.51, 0.51, -0.51, 0.51, 0.83, 0.9, LID, bottom=True)
    q = [(-0.47, -0.47, 0), (0.47, -0.47, 0), (0.47, -0.47, 0.84), (-0.47, -0.47, 0.84)]
    ps.patch(P.lo, q, 0.12, 0.88, 0.2, 0.85, DARK)
    for k in range(5):
        ps.patch(P.hi, q, 0.13, 0.87, 0.26 + k * 0.12, 0.31 + k * 0.12, PALE_DK, off=0.008)


KINDS = {"roof_cooler": roof_cooler, "roof_box": roof_box}
PIVOTS = ()
