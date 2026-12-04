"""Pole and pylon kinds: lamp, road_lamp, flagpole, bus_sign, guidepost, info_board, help_phone.
Sizes and looks: refpack/REFS.md. Frame as propkit (front -Y)."""

import math

import propshapes as ps
from propparts import (BLACK, BLACK_DK, BUILDING, CREAM, GALV, LAMP_LENS, LAWN, POLE_GREY, RED,
                       TRANSIT_BLUE, WATER, WHITE, back, both, front, obox, rtube, ycyl)

PHONE_GREY = ("white", (0.80, 0.81, 0.82))   # help-phone pylon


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
    """Calgary Transit stop sign as viewer/src/map/ground/dressing.ts sign(): grey pole r 0.04 m, 2.8 m, at (x, y) and the blue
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
    """Wayfinding fingerpost 3.0 m (Scurfield / EEEL plazas): slim black pole with a cap, five white finger arms
    0.7 m long stacked 2.2-2.85 m, each pointing its own way. No lettering."""
    ps.cyl(P.lo_only, 0, 0, [(0.04, 0), (0.04, 3.0)], BLACK, n=4)
    ps.cyl(P.md_only, 0, 0, [(0.045, 0), (0.04, 2.98), (0.03, 3.0)], BLACK, n=6)
    ps.cyl(P.hi, 0, 0, [(0.07, 0), (0.07, 0.02), (0.045, 0.03), (0.04, 2.97), (0.05, 2.98), (0.05, 3.0), (0.02, 3.02)],
           BLACK, n=10)
    for k, deg in enumerate((15, 160, 70, 235, 300)):
        a, z = math.radians(deg), 2.2 + 0.16 * k
        cx, cy = 0.38 * math.cos(a), 0.38 * math.sin(a)
        obox(P.lo_only if k in (0, 1, 3) else P.scratch, cx, cy, z, z + 0.11, 0.68, 0.03, a, WHITE, bottom=True)
        obox(P.md, cx, cy, z, z + 0.11, 0.68, 0.03, a, WHITE, bottom=True)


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
    """Emergency 'ASSISTANCE' phone pylon 2.0 m (EEEL, Lot 32): light-grey square post 0.26 m, blue head box 0.2 m tall
    and a little proud with a white handset mark on each face, dark speaker and button panel under it to the front.
    The side lettering is left out."""
    ps.box(P.lo, -0.13, 0.13, -0.13, 0.13, 0, 1.8, PHONE_GREY)
    ps.box(P.lo, -0.14, 0.14, -0.14, 0.14, 1.8, 2.0, TRANSIT_BLUE, bottom=True)
    ps.patch(P.md, front(-0.09, 0.09, 1.45, 1.72, -0.13), 0, 1, 0, 1, BLACK_DK)              # speaker and button panel
    ycyl(P.hi, 0, 1.52, 0.03, -0.134, -0.15, CREAM, n=8)                                     # call button
    w, h = (-0.14, 0.14), (1.8, 2.0)
    faces = [front(*w, *h, -0.14), back(*w, *h, 0.14), [(0.14, -0.14, 1.8), (0.14, 0.14, 1.8), (0.14, 0.14, 2.0),
             (0.14, -0.14, 2.0)], [(-0.14, 0.14, 1.8), (-0.14, -0.14, 1.8), (-0.14, -0.14, 2.0), (-0.14, 0.14, 2.0)]]
    for q in faces:                                                                          # handset mark: a 'C'
        for u0, u1, v0, v1 in ((0.3, 0.42, 0.32, 0.68), (0.3, 0.7, 0.68, 0.8), (0.3, 0.7, 0.2, 0.32)):
            ps.patch(P.hi, q, u0, u1, v0, v1, WHITE)
