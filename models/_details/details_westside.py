"""Kinds of models/_details (build_details.py) for the west side of campus: sign_wall, sign_solar (Collegiate Boulevard), lot_gantry (entry of Lot 10).
Seen from above only, sizes off the City aerial of Sep 2026 and its shadows: refpack/westside.md. Each draw(P) as in models/_tools/PROPS.md."""

import propshapes as ps
from props_lamps import hexlook

WHITE, SEAM, GREY = hexlook("ECECE8"), hexlook("B9BCBB"), hexlook("8D9091")
DARK, BLACK, CELL = hexlook("2E3234"), hexlook("232425"), hexlook("2C3E58")


def sign_wall(P):
    """White wall 3.2 x 0.45 x 2 m with a rounded top, on a grey foot. What is written on it is not known, so nothing is."""
    ps.box(P.lo, -1.55, 1.55, -0.16, 0.16, 0, 0.12, GREY)
    prof = [(-0.225, 0.12), (-0.225, 1.85), (-0.13, 2.0), (0.13, 2.0), (0.225, 1.85), (0.225, 0.12)]
    ps.solid(P.lo, [[(x, y, z) for y, z in prof] for x in (-1.6, 1.6)], lambda k, i: WHITE, (True, True))
    for s in (-1, 1):
        ps.box(P.hi, -1.6, 1.6, *sorted((s * 0.222, s * 0.229)), 0.5, 0.53, SEAM)


def sign_solar(P):
    """Solar-powered sign 5 m high: a narrow dark board 0.55 x 2.2 m on a steel pole, a panel of cells on top reaching out to its left, sloping back."""
    ps.box(P.lo, -0.05, 0.05, -0.05, 0.05, 0, 4.85, GREY)
    ps.box(P.lo, -0.28, 0.28, -0.14, -0.06, 1.6, 3.8, DARK, bottom=True)
    ps.box(P.md, -0.3, 0.3, -0.06, -0.03, 1.57, 3.83, GREY, bottom=True)
    top = [(-1.25, 0.4, 4.75), (0.1, 0.4, 4.75), (0.1, -0.3, 5.1), (-1.25, -0.3, 5.1)]
    ps.solid(P.lo, [top, [(x, y, z + 0.05) for x, y, z in top]], lambda k, i: CELL if i == -1 else GREY, (True, True))
    for x in (-0.8, -0.35):
        ps.solid(P.hi, [[(x - 0.01, 0.38, 4.815), (x + 0.01, 0.38, 4.815), (x + 0.01, -0.28, 5.145), (x - 0.01, -0.28, 5.145)],
                        [(x - 0.01, 0.38, 4.825), (x + 0.01, 0.38, 4.825), (x + 0.01, -0.28, 5.155), (x - 0.01, -0.28, 5.155)]], lambda k, i: GREY, (False, True))


def lot_gantry(P):
    """Black steel frame over the lanes of a car park entry, 15.4 m wide and 4.5 m high on three posts, four small lights hung from it."""
    for x in (-7.65, 2.5, 7.65):
        ps.box(P.lo, x - 0.07, x + 0.07, -0.07, 0.07, 0, 4.5, BLACK)
        ps.box(P.md, x - 0.17, x + 0.17, -0.17, 0.17, 0, 0.03, GREY)
    ps.solid(P.lo, [[(x, -0.07, 4.4), (x, 0.07, 4.4), (x, 0.07, 4.54), (x, -0.07, 4.54)] for x in (-7.72, 7.72)], lambda k, i: BLACK, (False, False))
    for x in (-5.0, 0.1, 3.6, 6.7):
        ps.box(P.md, x - 0.22, x + 0.22, -0.11, 0.11, 4.08, 4.4, BLACK, bottom=True)


KINDS = {"sign_wall": sign_wall, "sign_solar": sign_solar, "lot_gantry": lot_gantry}
PIVOTS = ("sign_solar",)
