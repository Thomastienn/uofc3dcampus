"""Shelter kinds: pay_shelter (Lot 32 pay station) and bus_shelter (Calgary Transit glass shelter with its stop sign).
Frame as propkit (front -Y). The bus shelter keeps the footprint, colours and sign plate of the box shelter it replaces
in viewer/src/map/dressing.ts (three.js z = Blender -y)."""

import math

import propshapes as ps
from propparts import (BLACK, BLACK_DK, CONCRETE, FRAME, GALV, PANE, POLE_GREY, RED, SH_FRAME, SH_FRIT, SH_GLASS, WHITE,
                       YELLOW, back, front)
from props_poles import _pole_sign


def _xquad(x, y0, y1, z0, z1, s):
    """Quad in the plane x facing s * X, wound for ps.patch (u along y, v up)."""
    return [(x, y0, z0), (x, y1, z0), (x, y1, z1), (x, y0, z1)] if s > 0 else \
        [(x, y1, z0), (x, y0, z0), (x, y0, z1), (x, y1, z1)]


def _pad(P, x0, x1, y0, y1):
    """Concrete pad 3 cm proud of the ground (lo: just its top) that ties the separate posts together."""
    ps.face(P.lo_only, [(x0, y0, 0.02), (x1, y0, 0.02), (x1, y1, 0.02), (x0, y1, 0.02)], CONCRETE, (0, 0, 1))
    ps.box(P.md, x0, x1, y0, y1, 0, 0.03, CONCRETE)


def bus_shelter(P):
    """Calgary Transit bus shelter 3.8 x 1.7 x 2.56 m, open to the road (front): flat dark roof on four posts, glass back
    and end walls in framed bays with a bird-safe frit band, stop sign on its own pole 0.6 m beside the right end."""
    _pad(P, -2.0, 2.65, -0.9, 0.9)
    ps.box(P.lo, -1.9, 1.9, -0.85, 0.85, 2.44, 2.56, SH_FRAME, bottom=True)                 # roof
    glass_lo = lambda k, i: SH_GLASS if i in (0, 2) else None
    ps.box(P.lo_only, -1.76, 1.76, 0.675, 0.725, 0.02, 2.45, glass_lo)
    for s in (-1, 1):
        ps.box(P.lo_only, *sorted((s * 1.755, s * 1.805)), -0.5, 0.7, 0.02, 2.45, lambda k, i: SH_GLASS if i in (1, 3) else None)
    ps.box(P.lo_only, 2.37, 2.43, -0.345, -0.285, 0, 2.8, POLE_GREY)
    _pole_sign(P.lo, P.md_only, P.scratch, 2.4, -0.3, 6)
    _pole_sign(P.scratch, P.hi, P.hi, 2.4, -0.3, 10)
    # md + hi: posts, panes
    for x in (-1.8, 1.8):
        for y in (-0.75, 0.75):
            ps.box(P.md, x - 0.04, x + 0.04, y - 0.04, y + 0.04, 0, 2.5, SH_FRAME)
    ps.box(P.md, -1.765, 1.765, 0.675, 0.725, 0.15, 2.35, SH_GLASS, bottom=True)
    for s in (-1, 1):
        ps.box(P.md, *sorted((s * 1.755, s * 1.805)), -0.5, 0.7, 0.155, 2.345, SH_GLASS, bottom=True)
    # hi: rails, mullions, fascia, frit bands
    for z0, z1 in ((0.1, 0.17), (2.33, 2.4)):
        ps.box(P.hi, -1.78, 1.78, 0.665, 0.735, z0, z1, SH_FRAME, bottom=True)
        for s in (-1, 1):
            ps.box(P.hi, *sorted((s * 1.745, s * 1.815)), -0.505, 0.705, z0 - 0.005, z1 + 0.005, SH_FRAME, bottom=True)
    ps.box(P.hi, -0.025, 0.025, 0.66, 0.74, 0.105, 2.395, SH_FRAME)                            # back mullion
    for s in (-1, 1):
        ps.box(P.hi, *sorted((s * 1.74, s * 1.82)), -0.53, -0.47, 0.09, 2.41, SH_FRAME)      # end-wall front edge
        for x, f in ((s * 1.805, s), (s * 1.755, -s)):
            ps.patch(P.hi, _xquad(x, -0.47, 0.665, 1.3, 1.4, f), 0, 1, 0, 1, SH_FRIT)
    for q in (front(-1.745, 1.745, 1.3, 1.4, 0.675), back(-1.745, 1.745, 1.3, 1.4, 0.725)):
        ps.patch(P.hi, q, 0, 1, 0, 1, SH_FRIT)
    ps.patch(P.hi, front(-1.9, 1.9, 2.44, 2.56, -0.85), 0, 1, 0.15, 0.85, BLACK)              # roof fascia band


def pay_shelter(P):
    """Parking pay shelter (Lot 32): glass booth 3 x 2 m on a pad, curved grey roof, red 'pay here' bands front and
    back, grey pay cabinet with screen and keypad, two yellow bollards in front. No lettering."""
    _pad(P, -1.6, 1.6, -1.65, 1.1)
    arc = lambda x, m: [(x, 1.15 * math.sin(t), 2.27 + 0.28 * math.cos(t)) for t in
                        [math.radians(-90 + 180 * j / (m - 1)) for j in range(m)]]
    ps.solid(P.lo_only, [arc(-1.6, 4), arc(1.6, 4)], FRAME, caps=(True, True))
    ps.solid(P.md, [arc(-1.6, 7), arc(1.6, 7)], FRAME, caps=(True, True))
    ps.box(P.lo_only, -1.41, 1.41, 0.93, 0.97, 0.02, 2.3, lambda k, i: PANE if i in (0, 2) else None)
    for x in (-1.45, 1.45):
        ps.box(P.lo_only, x - 0.02, x + 0.02, -0.91, 0.91, 0.02, 2.3, lambda k, i: PANE if i in (1, 3) else None)
    for y in (-0.99, 0.99):
        ys = y + 0.03 * (1 if y > 0 else -1)                                                  # outer face of the band
        ps.face(P.lo_only, [(-1.53, ys, 2.0), (1.53, ys, 2.0), (1.53, ys, 2.29), (-1.53, ys, 2.29)], RED, (0, ys, 0))
        ps.box(P.md, -1.53, 1.53, y - 0.03, y + 0.03, 2.0, 2.29, RED, bottom=True)
    for x in (-1.45, 1.45):
        for y in (-0.95, 0.95):
            ps.box(P.md, x - 0.04, x + 0.04, y - 0.04, y + 0.04, 0, 2.2, FRAME)
        ps.box(P.md, x - 0.02, x + 0.02, -0.93, 0.93, 0.15, 2.03, PANE, bottom=True)        # panes run into the posts
    ps.box(P.md, -1.43, 1.43, 0.93, 0.97, 0.15, 2.02, PANE, bottom=True)                     # back pane
    for z0, z1 in ((0.08, 0.17), (1.99, 2.06)):
        ps.box(P.hi, -1.44, 1.44, 0.92, 0.98, z0, z1, FRAME, bottom=True)                    # back rails
        for x in (-1.45, 1.45):
            ps.box(P.hi, x - 0.03, x + 0.03, -0.925, 0.925, z0 - 0.005, z1 + 0.005, FRAME, bottom=True)
    ps.box(P.lo, -0.35, 0.35, 0.35, 0.75, 0, 1.6, GALV)                                       # pay cabinet
    q = front(-0.35, 0.35, 0, 1.6, 0.35)
    ps.patch(P.hi, q, 0.2, 0.8, 0.72, 0.88, BLACK_DK)                                          # screen
    ps.patch(P.hi, q, 0.3, 0.7, 0.58, 0.68, BLACK)                                             # keypad
    ps.patch(P.hi, q, 0.25, 0.75, 0.92, 0.97, RED)                                             # header strip
    ps.patch(P.hi, q, 0.35, 0.65, 0.45, 0.5, WHITE)                                            # ticket slot
    for x in (-1.2, 1.2):
        ps.cyl(P.lo_only, x, -1.5, [(0.09, 0), (0.09, 0.9)], YELLOW, n=4)
        ps.cyl(P.md_only, x, -1.5, [(0.09, 0), (0.09, 0.85), (0.05, 0.9)], YELLOW, n=6)
        ps.cyl(P.hi, x, -1.5, [(0.09, 0), (0.09, 0.84), (0.075, 0.88), (0.04, 0.9)], YELLOW, n=10)
