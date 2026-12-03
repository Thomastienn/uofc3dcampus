"""Pole and pylon kinds: lamp, road_lamp, flagpole, bus_sign, guidepost, info_board, help_phone.
Sizes and looks: refpack/REFS.md. Frame as propkit (front -Y)."""

import propshapes as ps
from propparts import (BLACK, BLACK_DK, BLUE_LIGHT, BUILDING, CONCRETE, CREAM, GALV, LAMP_LENS, LAWN, POLE_GREY, RED,
                       TRANSIT_BLUE, WATER, WHITE, back, both, front, rtube, ycyl)


def lamp(P):
    """Campus post-top lamp, 3.58 m: black pole on a 0.45 m base, flat round 'mushroom' head over a white diffuser."""
    head = lambda k, i: LAMP_LENS if k == -1 else BLACK
    ps.cyl(P.lo_only, 0, 0, [(0.07, 0), (0.05, 3.4)], BLACK, n=4, caps=(False, False))
    ps.cyl(P.lo_only, 0, 0, [(0.38, 3.4), (0.12, 3.55)], head, n=6, caps=(True, True))
    for B, n, pole in ((P.md_only, 8, [(0.11, 0), (0.11, 0.42), (0.06, 0.5), (0.045, 3.3)]),
                       (P.hi, 12, [(0.13, 0), (0.13, 0.03), (0.11, 0.05), (0.11, 0.42), (0.07, 0.48), (0.055, 0.55),
                                   (0.045, 3.24), (0.065, 3.30)])):
        ps.cyl(B, 0, 0, pole, BLACK, n=n, caps=(False, False))
        ps.cyl(B, 0, 0, [(0.17, 3.30), (0.17, 3.40)], LAMP_LENS, n=n, caps=(True, False))   # diffuser
        cap = [(0.17, 3.40), (0.385, 3.425), (0.385, 3.45), (0.30, 3.50), (0.12, 3.56)]
        ps.cyl(B, 0, 0, cap + ([(0.04, 3.58)] if n > 8 else []), BLACK, n=n)


def road_lamp(P):
    """Galvanized road light, ~8 m: tapered pole on a base plate, bent arm 2 m over the road (front), cobra head."""
    ps.cyl(P.lo_only, 0, 0, [(0.11, 0), (0.06, 7.4)], GALV, n=4, caps=(False, False))
    ps.tube(P.lo_only, [(0.0, 7.3), (-1.95, 8.02)], 0.08, GALV)
    ps.box(P.lo_only, -0.17, 0.17, -2.8, -1.9, 7.9, 8.13, GALV, bottom=True)
    # cobra head: (y, half width, bottom z, top z) back to front
    heads = [(-1.88, 0.07, 7.96, 8.07), (-2.02, 0.15, 7.91, 8.12), (-2.45, 0.185, 7.91, 8.14), (-2.74, 0.15, 7.91, 8.10),
             (-2.81, 0.07, 7.94, 8.05)]
    sec = lambda y, w, zb, zt: [(-w, y, zb), (w, y, zb), (w, y, zt - 0.05), (0.7 * w, y, zt), (-0.7 * w, y, zt), (-w, y, zt - 0.05)]
    for B, n, arm in ((P.md_only, 6, [(0, 0, 7.2), (0, -0.25, 7.75), (0, -0.8, 7.98), (0, -1.9, 8.02)]),
                      (P.hi, 8, [(0, 0, 7.15), (0, -0.05, 7.45), (0, -0.2, 7.7), (0, -0.45, 7.88), (0, -0.8, 7.98),
                                 (0, -1.9, 8.02)])):
        pole = [(0.12, 0.03), (0.11, 0.35), (0.065, 7.3)] if n > 6 else [(0.11, 0), (0.065, 7.3)]
        ps.cyl(B, 0, 0, pole, GALV, n=n + 2)
        rtube(B, arm, 0.04, n, GALV)
    ps.solid(P.md, [sec(*h) for h in heads], GALV, caps=(True, True))
    ps.face(P.md, [(x, y, 7.906) for x, y in ((-0.13, -2.12), (0.13, -2.12), (0.13, -2.68), (-0.13, -2.68))], LAMP_LENS, (0, 0, -1))
    ps.box(P.hi, -0.2, 0.2, -0.2, 0.2, 0, 0.03, GALV)                                   # base plate
    for x in (-0.15, 0.15):
        for y in (-0.15, 0.15):
            ps.cyl(P.hi, x, y, [(0.025, 0.02), (0.025, 0.07)], GALV, n=6)               # anchor nuts


def flagpole(P):
    """Aluminium flagpole, 10.2 m, ball finial, halyard to a cleat, a 1.8 x 0.9 m Canada flag (red-white-red,
    a diamond for the leaf). OSM tags one Canada and one Alberta flag; every pole gets this one."""
    ps.cyl(P.lo_only, 0, 0, [(0.07, 0), (0.035, 10.1)], GALV, n=4)
    # flag columns (x, y wave) and a column colour each; both faces, 16 mm apart
    for B, cols in ((P.lo_only, [(0.0, 0.0), (0.5, 0.0), (1.4, 0.0), (1.86, 0.0)]),
                    (P.md, [(0.03, 0.0), (0.5, 0.05), (1.4, -0.05), (1.86, 0.02)])):
        for c, ((xa, ya), (xb, yb)) in enumerate(zip(cols, cols[1:])):
            look = WHITE if c == 1 else RED
            for s in (-1, 1):
                q = [(xa, ya + s * 0.008, 8.95), (xb, yb + s * 0.008, 8.95), (xb, yb + s * 0.008, 9.85), (xa, ya + s * 0.008, 9.85)]
                ps.face(B, q, look, (0, s, 0))
                if c == 1 and B is P.md:                                                   # leaf: diamond on the white band
                    pt = lambda u, v: [(1 - v) * ((1 - u) * a + u * b) + v * ((1 - u) * d + u * cc) for a, b, cc, d in zip(*q)]
                    pts = [pt(u, v) for u, v in ((0.5, 0.15), (0.72, 0.52), (0.5, 0.88), (0.28, 0.52))]
                    ps.face(B, [(x, y + s * 0.004, z) for x, y, z in pts], RED, (0, s, 0))
    for B, n, pole in ((P.md_only, 6, [(0.08, 0), (0.04, 10.0)]),
                       (P.hi, 10, [(0.12, 0), (0.085, 0.12), (0.08, 0.15), (0.04, 10.0)])):
        ps.cyl(B, 0, 0, pole, GALV, n=n, caps=(False, False))
        ps.cyl(B, 0, 0, [(0.06, 10.0), (0.06, 10.06), (0.045, 10.07), (0.07, 10.12), (0.045, 10.18), (0.012, 10.2)],
               GALV, n=n, caps=(True, True))                                                   # truck and ball
    rtube(P.hi, [(0.045, 0, 10.04), (0.045, 0, 1.25)], 0.005, 3, WHITE, side=(0, 1, 0))  # halyard
    ps.box(P.hi, 0.03, 0.06, -0.02, 0.02, 1.15, 1.35, GALV, bottom=True)                    # cleat


def _pole_sign(B_lo, B_md, B_hi, x, y, n):
    """Calgary Transit stop sign as viewer/src/map/dressing.ts sign(): grey pole r 0.04 m, 2.8 m, at (x, y) and the blue
    plate 0.45 x 0.55 x 0.04 m centred 2.55 m up with its front face 0.08 m in front of the pole centre (y - 0.08):
    the viewer lays the route face 5 mm in front of it."""
    ps.box(B_lo, x - 0.225, x + 0.225, y - 0.08, y - 0.04, 2.275, 2.825, TRANSIT_BLUE, bottom=True)
    ps.cyl(B_md, x, y, [(0.04, 0), (0.04, 2.8)], POLE_GREY, n=n)
    for z in (2.33, 2.77):                                                                 # clamp bands
        ps.cyl(B_hi, x, y, [(0.046, z - 0.025), (0.046, z + 0.025)], POLE_GREY, n=n, caps=(True, True))
    ps.cyl(B_hi, x, y, [(0.043, 2.8), (0.03, 2.82)], POLE_GREY, n=n)                       # pole cap


def bus_sign(P):
    """Calgary Transit bus stop pole sign: galvanized-grey pole, blue plate (route face drawn by the viewer), timetable case."""
    ps.box(P.lo_only, -0.03, 0.03, -0.045, 0.015, 0, 2.8, POLE_GREY)
    _pole_sign(P.lo, P.md_only, P.scratch, 0, 0, 6)
    _pole_sign(P.scratch, P.hi, P.hi, 0, 0, 10)
    ps.box(P.hi, -0.07, 0.07, -0.085, -0.02, 1.35, 1.85, BLACK, bottom=True)              # timetable case on the pole
    ps.patch(P.hi, front(-0.055, 0.055, 1.37, 1.83, -0.085), 0, 1, 0, 1, CREAM)


def guidepost(P):
    """Wayfinding pylon 0.4 x 0.2 x 2.4 m: concrete plinth, dark chamfered body, red cap, light panels front and back
    with abstract direction lines (no lettering)."""
    sq = lambda z: [(-0.2, -0.1, z), (0.2, -0.1, z), (0.2, 0.1, z), (-0.2, 0.1, z)]
    ps.solid(P.lo_only, [sq(0), sq(2.1), sq(2.4)], lambda k, i: RED if k > 0 else BLACK)
    ps.box(P.md, -0.23, 0.23, -0.13, 0.13, 0, 0.08, CONCRETE)
    c = 0.025
    sec = lambda z, w=0.2, d=0.1: [(-w + c, -d, z), (w - c, -d, z), (w, -d + c, z), (w, d - c, z), (w - c, d, z),
                                   (-w + c, d, z), (-w, d - c, z), (-w, -d + c, z)]
    ps.solid(P.md, [sec(0.07), sec(2.1)], BLACK, caps=(False, False))
    ps.solid(P.md, [sec(2.1), sec(2.12, 0.21, 0.11), sec(2.4, 0.21, 0.11)], RED)
    lines = [(0.1, 0.8, 0.78, 0.82), (0.1, 0.65, 0.68, 0.72), (0.1, 0.75, 0.56, 0.60), (0.1, 0.55, 0.44, 0.48),
             (0.1, 0.7, 0.32, 0.36), (0.1, 0.6, 0.20, 0.24)]
    both(P.md, -0.15, 0.15, 1.1, 2.0, -0.1, 0.1, [(0, 1, 0, 1, CREAM)])
    both(P.md, -0.15, 0.15, 1.1, 2.0, -0.1, 0.1, [(0, 1, 0.9, 1.0, RED)], off=0.008)
    both(P.hi, -0.15, 0.15, 1.1, 2.0, -0.1, 0.1,
         [(u0, u1, v0, v1, BLACK) for u0, u1, v0, v1 in lines] + [(0.82, 0.92, v0, v1, RED) for _, _, v0, v1 in lines],
         off=0.008)


def info_board(P):
    """Campus directory board 2.34 m: two dark posts, 1.24 x 1.4 m map face both sides (abstract lawns, water, buildings,
    paths, a red 'you are here' dot; no lettering) under a red header and a thin roof cap."""
    for x in (-0.66, 0.66):
        ps.box(P.lo, x - 0.05, x + 0.05, -0.05, 0.05, 0, 2.3, BLACK)
    sq = lambda z: [(-0.62, -0.04, z), (0.62, -0.04, z), (0.62, 0.04, z), (-0.62, 0.04, z)]
    ps.solid(P.lo, [sq(0.6), sq(2.0), sq(2.3)], lambda k, i: RED if k > 0 else BLACK, caps=(True, True))
    both(P.lo, -0.57, 0.57, 0.65, 1.95, -0.04, 0.04, [(0, 1, 0, 1, CREAM)])
    both(P.md_only, -0.57, 0.57, 0.65, 1.95, -0.04, 0.04, [(0.1, 0.45, 0.5, 0.8, LAWN)], off=0.008)
    ps.box(P.md, -0.74, 0.74, -0.07, 0.07, 2.29, 2.34, BLACK, bottom=True)                 # roof cap
    blocks = [(0.05, 0.4, 0.55, 0.92, LAWN), (0.55, 0.95, 0.08, 0.35, LAWN), (0.62, 0.85, 0.6, 0.75, WATER),
              (0.1, 0.3, 0.1, 0.3, BUILDING), (0.35, 0.5, 0.15, 0.45, BUILDING), (0.12, 0.32, 0.36, 0.48, BUILDING),
              (0.6, 0.92, 0.42, 0.55, BUILDING), (0.45, 0.6, 0.65, 0.9, BUILDING)]
    both(P.hi, -0.57, 0.57, 0.65, 1.95, -0.04, 0.04, blocks, off=0.008)
    both(P.hi, -0.57, 0.57, 0.65, 1.95, -0.04, 0.04, [(0.0, 1.0, 0.5, 0.53, WHITE)], off=0.012)    # paths
    both(P.hi, -0.57, 0.57, 0.65, 1.95, -0.04, 0.04, [(0.5, 0.53, 0.0, 0.49, WHITE), (0.5, 0.53, 0.54, 1.0, WHITE)], off=0.012)
    both(P.hi, -0.57, 0.57, 0.65, 1.95, -0.04, 0.04, [(0.46, 0.57, 0.46, 0.57, RED)], off=0.016)  # you are here
    both(P.hi, -0.62, 0.62, 2.0, 2.3, -0.04, 0.04, [(0.06, 0.14, 0.25, 0.75, WHITE), (0.18, 0.7, 0.4, 0.6, WHITE)])
    for x in (-0.66, 0.66):
        ps.box(P.hi, x - 0.09, x + 0.09, -0.09, 0.09, 0, 0.02, BLACK)                     # foot plates


def help_phone(P):
    """Emergency (blue-light) phone pylon, 2.75 m: dark chamfered column, red call panel with speaker and button to the
    front, white band, blue light with a dark cap on top."""
    ps.box(P.lo_only, -0.17, 0.17, -0.13, 0.13, 0, 2.45, BLACK)
    ps.box(P.lo_only, -0.14, 0.14, -0.15, -0.12, 1.05, 1.65, RED, bottom=True)
    ps.cyl(P.lo_only, 0, 0, [(0.11, 2.45), (0.11, 2.7)], BLUE_LIGHT, n=4)
    c = 0.03
    sec = lambda z, w=0.17, d=0.13: [(-w + c, -d, z), (w - c, -d, z), (w, -d + c, z), (w, d - c, z), (w - c, d, z),
                                     (-w + c, d, z), (-w, d - c, z), (-w, -d + c, z)]
    ps.solid(P.md, [sec(0), sec(2.4), sec(2.45, 0.15, 0.11)], BLACK)
    ps.box(P.md, -0.14, 0.14, -0.15, -0.12, 1.05, 1.65, RED, bottom=True)
    for B, n in ((P.md_only, 6), (P.hi, 12)):
        ps.cyl(B, 0, 0, [(0.1, 2.45), (0.1, 2.68)], BLUE_LIGHT, n=n, caps=(False, False))
        ps.cyl(B, 0, 0, [(0.12, 2.68), (0.12, 2.71), (0.05, 2.75)], BLACK, n=n, caps=(True, True))
    q = front(-0.14, 0.14, 1.05, 1.65, -0.15)
    ps.patch(P.hi, q, 0.2, 0.8, 0.62, 0.9, BLACK_DK)                                       # speaker grille
    ycyl(P.hi, 0, 1.22, 0.04, -0.148, -0.17, CREAM, n=8)                                   # call button
    ps.patch(P.hi, front(-0.11, 0.11, 1.8, 1.9, -0.13), 0, 1, 0, 1, WHITE)                 # white band front and back
    ps.patch(P.hi, back(-0.11, 0.11, 1.8, 1.9, 0.13), 0, 1, 0, 1, WHITE)
