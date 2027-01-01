"""Kinds of models/_details (build_details.py) on roofs: roof_vent, roof_gooseneck, roof_fan, roof_hatch, roof_dish, roof_pipes.
Sizes and looks: refpack/fixed.md. Seen from above and from afar: big shapes, few small parts."""

import math

import propshapes as ps
from details_fixed import ALU, ALU_DK, BOX_GREY_DK, UP
from propparts import BLACK, BLACK_DK, CONCRETE, GALV, WHITE, YELLOW, disc, obox, rtube, smooth

FLASH = ("white", (0.52, 0.53, 0.54))          # metal flashing at the foot
CURB = ("white", (0.62, 0.62, 0.60))           # curb wrapped in roofing
PIPE = ("white", (0.70, 0.71, 0.71))


def roof_vent(P):
    """Round gravity vent 0.3 m across, 0.7 m tall: galvanized pipe on a cone of flashing, a rain cap on straps over a dark gap."""
    ps.cyl(P.lo_only, 0, 0, [(0.15, 0), (0.15, 0.55)], ALU, n=5, caps=(False, False))
    ps.cyl(P.lo_only, 0, 0, [(0.26, 0.55), (0.02, 0.7)], ALU, n=5, caps=(True, True))
    with smooth(P.md):
        for B, n in ((P.md_only, 8), (P.hi, 18)):
            ps.cyl(B, 0, 0, [(0.25, 0), (0.15, 0.13)], FLASH, n=n, caps=(False, False))
            ps.cyl(B, 0, 0, [(0.15, 0.13), (0.15, 0.47)], ALU, n=n, caps=(False, False))
            ps.cyl(B, 0, 0, [(0.125, 0.45), (0.125, 0.57)], BLACK_DK, n=n, caps=(False, False))
            ps.cyl(B, 0, 0, [(0.26, 0.54), (0.26, 0.565), (0.02, 0.7)], ALU, n=n, caps=(True, True))
        ps.cyl(P.hi, 0, 0, [(0.158, 0.44), (0.158, 0.475)], ALU_DK, n=18, caps=(False, False))
        ps.cyl(P.hi, 0, 0, [(0.158, 0.25), (0.158, 0.275)], ALU_DK, n=18, caps=(False, False))
    for k in range(4):
        a = math.pi / 2 * k + 0.4
        obox(P.hi, 0.168 * math.cos(a), 0.168 * math.sin(a), 0.4, 0.545, 0.01, 0.03, a, GALV)


def roof_gooseneck(P):
    """Gooseneck duct 0.5 m wide, 1.05 m tall: up through a curb, over, and down again to a screened mouth at the front."""
    arc = lambda n: [(0.24 * math.cos(math.pi * k / n) - 0.02, 0.7 + 0.24 * math.sin(math.pi * k / n), math.pi * k / n) for k in range(n + 1)]
    h, t = 0.25, 0.13
    def duct(B, n):
        ring = lambda y, z, a: [(s * h, y + r * math.cos(a), z + r * math.sin(a)) for s, r in ((-1, -t), (1, -t), (1, t), (-1, t))]
        path = [(0.22, 0.25, 0.0), *arc(n), (-0.26, 0.56, math.pi)]
        ps.solid(B, [ring(*p) for p in path], lambda k, i: BLACK_DK if k == n + 2 else ALU, (False, True))
    ps.box(P.lo_only, -h, h, 0.09, 0.35, 0, 0.56, ALU)
    duct(P.md_only, 4), duct(P.hi, 9)
    ps.solid(P.lo_only, [[(x, 0.35, 0.7), (x, 0.13, 0.95), (x, -0.17, 0.95), (x, -0.39, 0.7), (x, -0.39, 0.56), (x, 0.35, 0.56)] for x in (-h, h)], ALU, (True, True))
    ps.box(P.md, -0.31, 0.31, 0.03, 0.41, 0, 0.25, CURB)
    ps.box(P.md, -0.34, 0.34, 0.0, 0.44, 0.25, 0.28, FLASH)
    for z, y0, y1 in ((0.68, 0.075, 0.365), (0.56, -0.405, -0.115)):                          # flanges round the joint and the mouth
        ps.box(P.hi, -0.265, 0.265, y0, y1, z - 0.005, z + 0.025, lambda k, i: BLACK_DK if k == -1 else ALU_DK, bottom=True)
    for k in range(7):                                                                       # the bird screen's wires, seen from below
        x = -0.21 + 0.07 * k
        ps.face(P.hi, [(x - 0.005, -0.38, 0.5515), (x + 0.005, -0.38, 0.5515), (x + 0.005, -0.14, 0.5515), (x - 0.005, -0.14, 0.5515)], GALV, (0, 0, -1))


def roof_fan(P):
    """Upblast exhaust fan: spun aluminium bowl 1.0 m across that opens to the sky round a domed motor cover, on a 0.76 m square curb."""
    ps.box(P.lo, -0.36, 0.36, -0.36, 0.36, 0, 0.34, CURB)
    ps.box(P.md, -0.39, 0.39, -0.39, 0.39, 0.34, 0.39, FLASH)
    ps.cyl(P.lo_only, 0, 0, [(0.3, 0.34), (0.5, 0.8)], ALU, n=6)
    ps.cyl(P.lo_only, 0, 0, [(0.24, 0.8), (0.2, 0.96)], ALU_DK, n=4)
    with smooth(P.md):
        ps.cyl(P.md_only, 0, 0, [(0.31, 0.39), (0.44, 0.52), (0.5, 0.82)], ALU, n=8, caps=(False, False))
        ps.cyl(P.hi, 0, 0, [(0.31, 0.39), (0.37, 0.43), (0.44, 0.52), (0.475, 0.65), (0.49, 0.81), (0.51, 0.82)], ALU, n=18, caps=(False, False))
        for B, n in ((P.md_only, 8), (P.hi, 18)):
            r = 0.5 if n == 8 else 0.51
            ring = [ps.circle((0, 0, 0.82), r, n), ps.circle((0, 0, 0.815), 0.455, n), ps.circle((0, 0, 0.6), 0.3, n)]
            for k in range(2):                                                                 # the rolled rim, then the dark throat inside
                for i in range(n):
                    j = (i + 1) % n
                    m = ring[k][i]
                    ps.face(B, [ring[k][i], ring[k][j], ring[k + 1][j], ring[k + 1][i]], BLACK if k else GALV, (-m[0], -m[1], 2))
            ps.cyl(B, 0, 0, [(0.3, 0.6), (0.27, 0.86), (0.18, 0.94), (0.05, 0.96)], ALU, n=n)
    for k in range(4):                                                                        # struts from the rim to the cover
        a = math.pi / 2 * k + math.pi / 4
        obox(P.hi, 0.375 * math.cos(a), 0.375 * math.sin(a), 0.80, 0.812, 0.2, 0.03, a, GALV, bottom=True)
    ps.box(P.hi, 0.361, 0.42, -0.06, 0.06, 0.12, 0.28, BOX_GREY_DK, bottom=True)                # its switch
    for x in (-0.3, 0.3):
        disc(P.hi, (x, -0.394, 0.365), 0.012, 6, GALV)


def roof_hatch(P):
    """Roof hatch 0.92 x 0.77 m on a 0.3 m curb, closed: domed galvanized cover with a handle, yellow guard rail 1.07 m high on three sides."""
    ps.box(P.md, -0.46, 0.46, -0.385, 0.385, 0, 0.3, CURB)
    ps.box(P.lo_only, -0.5, 0.5, -0.42, 0.42, 0, 0.38, ALU)
    sq = lambda m, z: [(-0.51 + m, -0.435 + m, z), (0.51 - m, -0.435 + m, z), (0.51 - m, 0.435 - m, z), (-0.51 + m, 0.435 - m, z)]
    ps.solid(P.md, [sq(0, 0.28), sq(0, 0.37), sq(0.09, 0.4)], ALU, (True, True))
    X, Y = 0.6, 0.53                                                                          # the front (-Y) is open to step out
    for x0, x1, y0, y1 in ((-X, -X + 0.05, -Y, Y), (X - 0.05, X, -Y, Y), (-X + 0.05, X - 0.05, Y - 0.05, Y)):
        ps.box(P.lo_only, x0, x1, y0, y1, 1.0, 1.06, lambda k, i: YELLOW if i in (-1, 1 if x0 > 0 else 3 if x1 < 0 else 2) else None)
    for x, y in ((-X + 0.02, -Y + 0.02), (X - 0.02, -Y + 0.02), (-X + 0.02, Y - 0.02), (X - 0.02, Y - 0.02)):
        ps.box(P.lo_only, x - 0.02, x + 0.02, y - 0.02, y + 0.02, 0, 1.0, lambda k, i: YELLOW if i == (1 if x > 0 else 3) or (i == (2 if y > 0 else 0)) else None)
        for B, n in ((P.md_only, 4), (P.hi, 6)):
            with smooth(B):
                ps.cyl(B, x, y, [(0.021, 0), (0.021, 1.05)], YELLOW, n=n)
    for z in (0.56, 1.05):
        for B, n in ((P.md_only, 4), (P.hi, 6)):
            with smooth(B):
                for s in (-1, 1):
                    rtube(B, [(s * (X - 0.02), -Y - 0.01, z), (s * (X - 0.02), Y + 0.01, z)], 0.0205, n, YELLOW, caps=(True, True))
                rtube(B, [(-X - 0.005, Y - 0.02, z), (X + 0.005, Y - 0.02, z)], 0.019, n, YELLOW, side=(0, 1, 0), caps=(True, True))
    rtube(P.hi, [(-0.07, -0.437, 0.325), (-0.07, -0.48, 0.325), (0.07, -0.48, 0.325), (0.07, -0.437, 0.325)], 0.009, 6, BLACK, side=UP)
    for x in (-0.3, 0.3):
        ps.box(P.hi, x - 0.05, x + 0.05, 0.425, 0.455, 0.25, 0.33, BOX_GREY_DK, bottom=True)        # hinges


def roof_dish(P):
    """Satellite dish 1.0 m across on a short mast, feed arm in front, standing on a steel frame held down by concrete blocks."""
    e = math.radians(35)                                                                      # it looks up 35 degrees
    f, u = (0, -math.cos(e), math.sin(e)), (0, math.sin(e), math.cos(e))                      # where it looks, its own up
    c = (0, 0.06, 0.8)
    at = lambda r, a, d: tuple(cc + r * math.cos(a) * s + r * math.sin(a) * uu + d * ff for cc, s, uu, ff in zip(c, (1, 0, 0), u, f))
    ring = lambda r, d, n: [at(r, 2 * math.pi * k / n, d) for k in range(n)]
    def dish(B, n, radii):
        shell = [(r, 0.16 * (r / 0.5) ** 2) for r in radii]
        for off, look, s in ((0.0, WHITE, 1), (-0.018, PIPE, -1)):                              # bowl, then its back
            for (r0, d0), (r1, d1) in zip(shell, shell[1:]):
                a, b = ring(r0, d0 + off, n), ring(r1, d1 + off, n)
                for i in range(n):
                    j = (i + 1) % n
                    ps.face(B, [a[i], a[j], b[j], b[i]], look, tuple(s * q for q in f))
            ps.face(B, ring(shell[0][0], shell[0][1] + off, n), look, tuple(s * q for q in f))
        a, b = ring(0.5, 0.16, n), ring(0.5, 0.142, n)
        ps.solid(B, [b, a], PIPE, (False, False))                                            # rim
    for s in (1, -1):
        ps.face(P.lo_only, ring(0.5, 0.1 + 0.005 * s, 8), WHITE if s > 0 else PIPE, tuple(s * q for q in f))
    ps.box(P.lo_only, -0.03, 0.03, 0.12, 0.18, 0, 0.85, ALU_DK)
    ps.box(P.lo_only, -0.5, 0.5, -0.1, 0.4, 0, 0.1, CONCRETE)
    with smooth(P.md):
        dish(P.md_only, 10, (0.2, 0.5))
        dish(P.hi, 16, (0.14, 0.33, 0.5))
        for B, n in ((P.md_only, 4), (P.hi, 6)):
            ps.cyl(B, 0, 0.16, [(0.03, 0.03), (0.03, 0.86)], ALU_DK, n=n)
            rtube(B, [at(0.49, -math.pi / 2, 0.13), at(0.2, -math.pi / 2, 0.56)], 0.014, n, ALU_DK)
    ps.box(P.hi, -0.05, 0.05, 0.085, 0.2, 0.72, 0.84, BOX_GREY_DK, bottom=True)                  # bracket
    tip, near = at(0.2, -math.pi / 2, 0.56), at(0.13, -math.pi / 2, 0.47)
    for B, n in ((P.md_only, 4), (P.hi, 6)):
        rtube(B, [tip, near], 0.032, n, BLACK, caps=(True, True))                              # the feed looks back at the bowl
    for y in (-0.08, 0.4):
        ps.box(P.md, -0.5, 0.5, y - 0.02, y + 0.02, 0, 0.04, ALU_DK)
    ps.box(P.hi, -0.02, 0.02, -0.06, 0.38, 0.001, 0.038, ALU_DK)
    for x in (-0.33, 0.33):
        ps.box(P.md, x - 0.15, x + 0.15, -0.16, 0.48, 0.041, 0.16, CONCRETE, bottom=True)
        ps.face(P.hi, [(x - 0.15, 0.155, 0.163), (x + 0.15, 0.155, 0.163), (x + 0.15, 0.165, 0.163), (x - 0.15, 0.165, 0.163)], BLACK, UP)


def roof_pipes(P):
    """Pipe run 3 m long (along X): a yellow gas pipe and a thicker clad pipe on three black rubber blocks with yellow ends, both bending down into the roof."""
    for x in (-1.05, 0, 1.05):
        ps.solid(P.lo, [[(x - 0.08, y, 0), (x + 0.08, y, 0), (x + 0.055, y, 0.11), (x - 0.055, y, 0.11)] for y in (-0.24, 0.24)],
                 lambda k, i: None if i == 0 or k != 0 else BLACK)
        for y, s in ((-0.243, -1), (0.243, 1)):
            ps.face(P.md, [(x - 0.07, y, 0.02), (x + 0.07, y, 0.02), (x + 0.05, y, 0.09), (x - 0.05, y, 0.09)], YELLOW, (0, s, 0))
    ps.box(P.lo_only, -1.5, 1.5, -0.15, -0.09, 0.13, 0.2, lambda k, i: YELLOW if i in (0, -1) else None)
    ps.box(P.lo_only, -1.5, 1.5, 0.05, 0.17, 0.11, 0.25, lambda k, i: PIPE if i in (0, 2, -1) else None)
    with smooth(P.md):
        for B, n in ((P.md_only, 5), (P.hi, 8)):
            for y, r, z, look in ((-0.12, 0.034, 0.145, YELLOW), (0.11, 0.07, 0.18, PIPE)):
                bend = [(1.5 - 0.07, z), (1.5, z - 0.07)] if B is P.hi else [(1.5, z)]
                path = [(-x, y, zz) for x, zz in [(1.5, 0), *bend[::-1]]] + [(x, y, zz) for x, zz in [*bend, (1.5, 0)]]
                rtube(B, path, r, n, look, side=(0, 1, 0))
        for x in (-0.55, 0.55):
            ps.xcyl(P.hi, 0.11, 0.18, 0.078, x - 0.02, x + 0.02, ALU_DK, n=8, caps=(True, True))    # cladding bands
    for x in (-1.05, 0, 1.05):
        ps.box(P.hi, x - 0.02, x + 0.02, -0.17, -0.07, 0.11, 0.186, GALV)                          # strap over the gas pipe
    for x in (-1.5, 1.5):
        ps.cyl(P.hi, x, 0.11, [(0.13, 0), (0.08, 0.05)], FLASH, n=8, caps=(False, False))
        ps.cyl(P.hi, x, -0.12, [(0.085, 0), (0.042, 0.045)], FLASH, n=8, caps=(False, False))


KINDS = {f.__name__: f for f in (roof_vent, roof_gooseneck, roof_fan, roof_hatch, roof_dish, roof_pipes)}
