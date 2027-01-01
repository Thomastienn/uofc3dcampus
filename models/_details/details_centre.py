"""Kinds of models/_details (build_details.py) for the centre of campus: table_terrace, cafe_set (MacEwan Student Centre
terraces), seat_flag (round the flagpole on Swann Mall). Seen: refpack/centre.md. Each draw(P) as in models/_tools/PROPS.md."""

import propshapes as ps
from props_lamps import hexlook

GREY, GREY_DK, LEG = hexlook("8E8E88"), hexlook("7B7B76"), hexlook("4A4C4C")
SAND, SAND_DK, CHAIR = hexlook("CDBFA4"), hexlook("8C8272"), hexlook("46484A")
CONC = ("white", (0.78, 0.77, 0.74))
PLANK, PLANK_DK = hexlook("8A837A"), hexlook("766F67")


def table_terrace(P):
    """Long grey slat picnic table, 2.2 x 1.7 m: a top and two fixed benches on two leg frames."""
    for y0, y1, z, n in ((-0.38, 0.38, 0.75, 4), (-0.85, -0.55, 0.45, 2), (0.55, 0.85, 0.45, 2)):
        ps.box(P.lo_only, -1.1, 1.1, y0, y1, z - 0.06, z, GREY)
        ps.box(P.md_only, -1.1, 1.1, y0, y1, z - 0.05, z, GREY, bottom=True)
        w = (y1 - y0) / n
        for k in range(n):
            ps.box(P.hi, -1.1, 1.1, y0 + k * w + 0.008, y0 + (k + 1) * w - 0.008, z - 0.045, z, (GREY, GREY_DK)[k % 2], bottom=True)
    ps.box(P.lo_only, -0.05, 0.05, -0.3, 0.3, 0, 0.69, LEG)
    for x in (-0.75, 0.75):
        ps.box(P.md, x - 0.035, x + 0.035, -0.84, 0.84, 0.33, 0.4, LEG, bottom=True)   # cross bar that carries the benches
        for s in (-1, 1):
            ps.tube(P.md, [(s * 0.62, 0.015), (s * 0.24, 0.7)], 0.06, LEG, x=x)


def _chair(P, x, y, s):
    """Dark metal chair at the table's side `s` (its back away from the table)."""
    ps.box(P.md, x - 0.21, x + 0.21, y - 0.21, y + 0.21, 0.43, 0.46, CHAIR, bottom=True)
    ps.box(P.md, x - 0.21, x + 0.21, *sorted((y + s * 0.2, y + s * 0.225)), 0.6, 0.86, CHAIR, bottom=True)
    for dx in (-0.19, 0.19):
        ps.tube(P.md, [(y + s * 0.21, 0), (y + s * 0.21, 0.6)], 0.025, CHAIR, x=x + dx)
        ps.tube(P.hi, [(y - s * 0.19, 0), (y - s * 0.19, 0.43)], 0.025, CHAIR, x=x + dx)


def cafe_set(P):
    """Square sand-coloured cafe table 0.9 m on one foot, with two dark metal chairs across it."""
    ps.box(P.lo, -0.45, 0.45, -0.45, 0.45, 0.71, 0.75, SAND)
    ps.box(P.lo, -0.04, 0.04, -0.04, 0.04, 0, 0.71, SAND_DK)
    ps.box(P.md, -0.26, 0.26, -0.26, 0.26, 0, 0.025, SAND_DK)
    for s in (-1, 1):
        ps.box(P.lo_only, -0.2, 0.2, *sorted((s * 0.5, s * 0.85)), 0.4, 0.46, CHAIR)
        _chair(P, 0.03 * s, s * 0.66, s)


def seat_flag(P):
    """Three-cornered seat platform, 4.3 m along its north side: weathered slats on a concrete plinth."""
    a, b, c = (-2.15, 2.15), (2.15, 0.75), (-0.15, -2.15)          # corners, from the aerial
    mid = [sum(p[i] for p in (a, b, c)) / 3 for i in (0, 1)]
    inset = [tuple(m + 0.93 * (v - m) for v, m in zip(p, mid)) for p in (c, b, a)]
    ps.solid(P.lo, [[(*p, z) for p in inset] for z in (0, 0.39)], CONC, (False, False))

    def strip(t0, t1):
        at = lambda e, t: tuple(p + (q - p) * t for p, q in zip(c, e))
        return [at(a, t0), at(b, t0), at(b, t1), at(a, t1)]
    for B in (P.lo_only, P.md_only):
        ps.solid(B, [[(*p, z) for p in (c, b, a)] for z in (0.38, 0.45)], PLANK, (False, True))
    n = 16
    for k in range(n):
        q = strip((k + 0.06) / n, (k + 0.94) / n)
        ps.solid(P.hi, [[(*p, z) for p in q] for z in (0.4, 0.45)], (PLANK, PLANK_DK)[k % 2], (False, True))


KINDS = {"table_terrace": table_terrace, "cafe_set": cafe_set, "seat_flag": seat_flag}
