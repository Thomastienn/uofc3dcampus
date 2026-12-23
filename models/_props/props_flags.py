"""Flagpole kinds: a 9 m tapered aluminium pole, bell truck, halyard, cleat and base collar with one flag, or none. Which flag stands where:
viewer/src/map/ground/furniture.ts; sources: refpack/REFS.md. Origin at the pole (PIVOTS). The cloth hangs off the pole to +X with a
resting wave and droop; viewer/src/life/nature/flags.ts adds the motion to every vertex with x > 0.1 and z > 6 (glTF y)."""

import math

from mathutils.geometry import tessellate_polygon

import propshapes as ps
from lettering import letters
from propparts import GALV, WHITE, rtube

X0, W, Z1, H = 0.1, 1.8, 8.7, 0.9          # hoist x, length, top edge, height
hexlook = lambda h: ("white", tuple(int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)))
RED, BLUE, BLACK = hexlook("D52B1E"), hexlook("1B4FA0"), hexlook("26262A")
GOLD, GREEN, SKY = hexlook("F2C230"), hexlook("3E8B45"), hexlook("5C8FC4")

# half of the maple leaf, stem foot to tip, as shares of the leaf's height from its middle: eleven points in all
LEAF = [(.018, -.5), (.030, -.285), (.250, -.325), (.222, -.240), (.462, -.045), (.408, -.018), (.455, .130), (.318, .100), (.290, .165),
        (.180, .045), (.232, .330), (.150, .283), (0, .5)]


def _clip(poly, axis, lo, hi):
    """Convex polygon cut to lo <= p[axis] <= hi."""
    for at, sign in ((lo, 1), (hi, -1)):
        out = []
        for a, b in zip(poly, poly[1:] + poly[:1]):
            da, db = sign * (a[axis] - at), sign * (b[axis] - at)
            if da >= 0:
                out.append(a)
            if da * db < 0:
                t = da / (da - db)
                out.append(tuple(p + t * (q - p) for p, q in zip(a, b)))
        poly = out
    return poly


class Cloth:
    """Draws flat shapes (u along the fly, v up, m from the hoist foot) on both faces of the hanging cloth, cut at its columns so
    each piece lies on the cloth however it waves. Passed to letters() in a builder's place."""

    def __init__(self, B, cols, gap=0.01):
        self.B, self.cols, self.gap = B, cols, gap      # gap between layers: more than the cloth bends within a column (flags.ts)

    def at(self, u, v, side, off):
        k = max(0, min(self.cols - 1, int(u / W * self.cols)))
        (y0, z0), (y1, z1) = ((0.10 * t * math.sin(5.5 * t), 0.30 * t ** 1.5) for t in (k / self.cols, (k + 1) / self.cols))
        f = u / W * self.cols - k                                     # straight between columns, as the cloth's own faces are
        return (X0 + 0.95 * u, y0 + f * (y1 - y0) + side * off, Z1 - H + v - z0 - f * (z1 - z0))

    def shape(self, pts, look, layer):
        if len(pts) > 4:
            tris = [[pts[i] for i in t] for t in tessellate_polygon([[(u, v, 0) for u, v in pts]])]
        else:
            tris = [list(pts)]
        for t in tris:
            for k in range(self.cols):
                q = _clip(t, 0, W * k / self.cols, W * (k + 1) / self.cols)
                q = [p for p, n in zip(q, q[1:] + q[:1]) if math.dist(p, n) > 1e-5]
                if len(q) > 2:
                    for s in (-1, 1):
                        ps.face(self.B, [self.at(u, v, s, 0.004 + self.gap * layer) for u, v in q], look, (0, s, 0))

    def print(self, text, u, v, h, look):
        me = self

        class Pen:
            uv_flat = staticmethod(lambda *_: None)

            def face(_, q, _uv, _tint, facing=None):
                for s in (-1, 1):                                     # each side reads left to right
                    ps.face(me.B, [me.at(u - s * x, v + z, s, 0.004 + me.gap) for x, _y, z in q], look, (0, s, 0))
        letters(Pen(), text, (0, 0, 0), h, align="CENTER", weight=0.015, res=1)


def _rect(u0, v0, u1, v1):
    return [(u0, v0), (u1, v0), (u1, v1), (u0, v1)]


def canada(C, fine):
    q = W / 4
    C.shape(_rect(0, 0, q, H), RED, 0), C.shape(_rect(q, 0, 3 * q, H), WHITE, 0), C.shape(_rect(3 * q, 0, W, H), RED, 0)
    s = 0.86 * H
    C.shape([(W / 2 + s * x, H / 2 + s * y) for x, y in LEAF] + [(W / 2 - s * x, H / 2 + s * y) for x, y in reversed(LEAF[:-1])], RED, 1)


def alberta(C, fine):
    C.shape(_rect(0, 0, W, H), BLUE, 0)
    m, w, t, b = W / 2, 0.19, 0.70, 0.17                              # the shield: St George's cross over mountains, hills and wheat
    foot = [(m - w, 0.36), (m - 0.12, 0.23), (m, b), (m + 0.12, 0.23), (m + w, 0.36)]
    if not fine:
        C.shape(foot[:1] + foot[1:] + [(m + w, 0.55), (m - w, 0.55)], GOLD, 1), C.shape(_rect(m - w, 0.55, m + w, t), WHITE, 1)
        return
    C.shape([(m - w - .02, 0.35), (m - 0.13, 0.215), (m, b - .025), (m + 0.13, 0.215), (m + w + .02, 0.35), (m + w + .02, t + .02), (m - w - .02, t + .02)], WHITE, 1)
    C.shape(foot, GOLD, 2), C.shape(_rect(m - w, 0.36, m + w, 0.42), GREEN, 2), C.shape(_rect(m - w, 0.42, m + w, 0.56), SKY, 2)
    C.shape([(m - w, 0.42), (m + w, 0.42), (m + w, 0.47), (m + 0.10, 0.53), (m + 0.03, 0.47), (m - 0.06, 0.54), (m - 0.14, 0.48), (m - w, 0.5)], WHITE, 3)
    C.shape(_rect(m - w, 0.61, m + w, 0.65), RED, 2), C.shape(_rect(m - 0.022, 0.56, m + 0.022, 0.61), RED, 2), C.shape(_rect(m - 0.022, 0.65, m + 0.022, t), RED, 2)


def ucalgary(C, fine):
    C.shape(_rect(0, 0, W, H), WHITE, 0)
    m = W / 2
    sh = lambda k: [(m + k * x, 0.60 + k * y) for x, y in ((-.15, .2), (-.15, -.03), (-.09, -.14), (0, -.2), (.09, -.14), (.15, -.03), (.15, .2))]
    C.shape(sh(1), BLACK, 1)
    C.shape([(m - .135, .785), (m - .135, .68), (m + .135, .68), (m + .135, .785)], hexlook("E0562B"), 2)
    C.shape([(m - .135, .66), (m - .135, .575), (m - .08, .47), (m, .42), (m + .08, .47), (m + .135, .575), (m + .135, .66)], GOLD, 2)
    if fine:
        C.shape([(m - .08, .62), (m, .56), (m + .08, .62), (m + .08, .585), (m, .5), (m - .08, .585)], BLACK, 3)
        C.print("UNIVERSITY OF", m, 0.27, 0.07, BLACK), C.print("CALGARY", m, 0.10, 0.125, BLACK)
    else:
        C.shape(_rect(m - .4, .1, m + .4, .3), hexlook("8A8A8E"), 1)


def treaty7(C, fine):
    C.shape(_rect(0, 0, W, H), WHITE, 0)
    m, n = W / 2, 14 if fine else 8
    disc = lambda r, z: [(m + r * math.cos(2 * math.pi * k / n), z + r * math.sin(2 * math.pi * k / n)) for k in range(n)]
    C.shape(disc(0.24, 0.58), SKY, 1)
    if fine:
        C.shape([p for p in disc(0.225, 0.58) if p[1] < 0.53], GREEN, 2), C.shape([(m + .10 + .045 * math.cos(k), .70 + .045 * math.sin(k)) for k in range(6)], GOLD, 2)
    for k in range(-3, 4):                                            # seven feathers, one a nation
        x, z = m + 0.085 * k, 0.33 + 0.012 * k * k
        C.shape([(x, z), (x - .028, z - .08), (x - .022, z - .2), (x, z - .25), (x + .022, z - .2), (x + .028, z - .08)] if fine
                else [(x - .024, z), (x - .024, z - .23), (x + .024, z - .23), (x + .024, z)], BLACK, 1)


def _pole(flag):
    def kind(P):
        ps.cyl(P.lo_only, 0, 0, [(0.075, 0), (0.04, 9.0)], GALV, n=4)
        ps.cyl(P.md_only, 0, 0, [(0.2, 0), (0.085, 0.12), (0.04, 8.92), (0.06, 8.94), (0.045, 9.04)], GALV, n=8)
        ps.cyl(P.hi, 0, 0, [(0.2, 0), (0.2, 0.03), (0.16, 0.09), (0.1, 0.13), (0.085, 0.14), (0.085, 2.5), (0.04, 8.9), (0.062, 8.905), (0.066, 8.95),
                            (0.05, 9.02), (0.052, 9.03), (0.03, 9.06)], GALV, n=16)                        # collar, taper, bell truck
        for y in (-0.02, 0.02):                                                              # halyard, both falls
            rtube(P.hi, [(0.058, y, 8.9), (0.092, y, 1.3)], 0.005, 3, WHITE, side=(0, 1, 0))
        ps.box(P.hi, 0.08, 0.11, -0.012, 0.012, 1.2, 1.4, GALV, bottom=True)                 # cleat
        if flag:
            for z in (Z1 - 0.03, Z1 - H + 0.03):
                ps.box(P.hi, 0.05, X0 + 0.02, -0.012, 0.012, z - 0.012, z + 0.012, GALV, bottom=True)   # snap hooks
            flag(Cloth(P.hi, 12), True), flag(Cloth(P.md_only, 6, 0.022), False)
            C = Cloth(P.lo_only, 1)
            {canada: lambda: [C.shape(_rect(a * W, 0, b * W, H), c, 0) for a, b, c in ((0, .25, RED), (.25, .75, WHITE), (.75, 1, RED))],
             alberta: lambda: C.shape(_rect(0, 0, W, H), BLUE, 0)}.get(flag, lambda: C.shape(_rect(0, 0, W, H), WHITE, 0))()
    return kind


flagpole = _pole(None)
flag_canada, flag_alberta, flag_ucalgary, flag_treaty7 = (_pole(f) for f in (canada, alberta, ucalgary, treaty7))
