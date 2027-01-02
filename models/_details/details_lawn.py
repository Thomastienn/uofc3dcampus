"""Kinds of models/_details (build_details.py) the west strip's second check found: log_ring (the lawn east of the Olympic Oval), cover_blue (beside
Glacier Hall), sign_posts (Collegiate Boulevard), lane_signal (University Avenue at Lot 11). Seen from above only, sizes off the City aerial of Sep 2026
and its shadows: refpack/lawn.md. Each draw(P) as in models/_tools/PROPS.md."""

import math

import propshapes as ps
from props_lamps import hexlook

LOGS, CUT = (hexlook("8A5A43"), hexlook("77503F"), hexlook("946A4C")), hexlook("B99672")
RAIL, TARP, TARP_LT = hexlook("B9B3A4"), hexlook("3F66A8"), hexlook("7F9FD0")
PANEL, GREY = hexlook("DFE0DC"), hexlook("8D9091")
DARK, BLACK, CONC = hexlook("3A3E40"), hexlook("1E2021"), hexlook("C9C6BD")


def log_ring(P):
    """Five logs end over end in a ring 4.2 m across, half a metre up on short stubs, one corner to the front."""
    for B, n in ((P.lo_only, 3), (P.md_only, 5), (P.hi, 9)):
        for k in range(5):
            a, b = (math.radians(-90 + 72 * (k + s)) for s in (0, 1))
            p, q = (2.1 * math.cos(a), 2.1 * math.sin(a) + 0.2), (2.1 * math.cos(b), 2.1 * math.sin(b) + 0.2)
            L = math.dist(p, q)
            ux, uy = (q[0] - p[0]) / L, (q[1] - p[1]) / L
            r, z = (0.24, 0.24) if n == 3 else (0.13, 0.48) if k % 2 else (0.11, 0.42)   # from afar on the ground, without its stubs
            end = lambda c, s: [(c[0] + s * 0.22 * ux - uy * r * math.cos(t), c[1] + s * 0.22 * uy + ux * r * math.cos(t), z + r * math.sin(t)) for t in (2 * math.pi * i / n - math.pi / 2 for i in range(n))]
            ps.solid(B, [end(p, -1), end(q, 1)], lambda _, side, skin=LOGS[k % 3]: CUT if side < 0 else skin, caps=(True, True))
    for k in range(5):
        a = math.radians(-90 + 72 * k)
        ps.cyl(P.md, 1.98 * math.cos(a), 1.98 * math.sin(a) + 0.2, [(0.1, 0), (0.1, 0.36)], LOGS[1], n=5)


def cover_blue(P):
    """Blue tarpaulin 2.2 x 2 m over something knee-high, in a low pen of pale rails 3 x 2.9 m."""
    for s in (-1, 1):
        ps.box(P.md, -1.5, 1.5, *sorted((s * 1.39, s * 1.45)), 0.3, 0.42, RAIL, bottom=True)
        ps.box(P.md, *sorted((s * 1.44, s * 1.5)), -1.39, 1.39, 0.3, 0.42, RAIL, bottom=True)
        for x in (-1.45, 1.45):
            ps.box(P.md, x - 0.05, x + 0.05, s * 1.4 - 0.05, s * 1.4 + 0.05, 0, 0.5, RAIL)
    zs = ((1.12, 1.0, 0), (1.06, 0.95, 0.4), (0.8, 0.7, 0.55), (0.25, 0.2, 0.6))
    ps.box(P.lo_only, -1.1, 1.1, -1.1, 1.1, 0, 0.55, TARP_LT)
    ps.solid(P.md, [[(0.1 + x * i, -0.35 + y * j, z + (0.05 * i * j if 0.3 < z < 0.6 else 0)) for i, j in ((-1, -1), (1, -1), (1, 1), (-1, 1))] for x, y, z in zs],
             lambda k, i: TARP_LT if k > 1 else TARP, caps=(False, True))


def sign_posts(P):
    """Road sign on two steel posts: a pale panel 1.3 x 0.85 m, 1.6 m over the grass. What is on it is not known, so nothing is."""
    for x in (-0.55, 0.55):
        ps.box(P.lo, x - 0.04, x + 0.04, -0.03, 0.06, 0, 2.4, GREY)
    ps.box(P.lo, -0.65, 0.65, -0.06, -0.03, 1.6, 2.45, PANEL, bottom=True)


def lane_signal(P):
    """Signal between two lanes, 3.5 m high: a dark post, a slim dark head on its upper half, a small lamp out to either side, none of them lit."""
    ps.box(P.md, -0.28, 0.28, -0.28, 0.28, 0, 0.06, CONC)
    ps.box(P.lo, -0.05, 0.05, -0.05, 0.05, 0, 1.9, DARK)
    ps.box(P.lo, -0.13, 0.13, -0.14, 0.14, 1.9, 3.5, BLACK, bottom=True)
    ps.box(P.md, -0.42, 0.42, -0.025, 0.025, 2.72, 2.77, DARK, bottom=True)
    ps.box(P.lo_only, -0.54, 0.54, -0.1, 0.1, 2.68, 2.82, BLACK)
    for s in (-1, 1):
        ps.box(P.md, *sorted((s * 0.36, s * 0.54)), -0.1, 0.1, 2.64, 2.86, BLACK)
        for z in (2.15, 2.7, 3.25):
            ps.box(P.hi, -0.09, 0.09, *sorted((s * 0.139, s * 0.146)), z - 0.16, z + 0.16, DARK, bottom=True)


KINDS = {"log_ring": log_ring, "cover_blue": cover_blue, "sign_posts": sign_posts, "lane_signal": lane_signal}
PIVOTS = ()
