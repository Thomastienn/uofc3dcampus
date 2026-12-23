"""Sidewalk plow for the winter paths (viewer life/winter/plow.ts), three LOD tiers (propkit family "vehicles"):

    sidewalk_plow   articulated municipal tractor: glass cab in front, engine box behind, front blade, amber lamps

    flatpak run org.blender.Blender -b --factory-startup --python "$PWD/models/_vehicles/build_plow.py"

Writes models/_vehicles/sidewalk_plow.glb, _md, _lo, plow.blend and renders/plow.png, a side build that leaves
variants.json alone (the parked cars never pick it). Frame as the cars: +X right, +Y back, +Z up, front -Y, origin
on the ground at the footprint centre. A fixed golden-orange livery (the viewer does not tint it), no makes or
lettering. Shape and proportions of the Trackless MT7, the common sidewalk tractor of Canadian cities (photos: SOURCES.md);
which machine campus runs is not known [inferred]. About 4.0 (with blade) x 1.5 x 2.2 m.
"""

import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [os.path.join(HERE, "..", "_tools"), HERE]
import propkit as pk  # noqa: E402
import propshapes as ps  # noqa: E402

ORANGE = ("white", (0.98, 0.60, 0.05))
STEEL = ("metal_light", ps.ONE)
DARK = ("grey_dark", (0.45, 0.45, 0.45))
MESH = ("grey_dark", (0.25, 0.25, 0.25))
RIM = ("metal_light", (0.85, 0.85, 0.85))
GLASS = ("glass_black", ps.ONE)
AMBER = ("white", (1.0, 0.55, 0.06))
RED = ("white", (0.75, 0.07, 0.09))
W, R = 0.60, 0.36                                 # half width of the cab and engine box; tyre radius
AXLES = (-1.04, 0.82)


def slab(B, w, prof, look):
    """Side profile [(y, z)] (convex) drawn through from -w to w; look(edge) or one look; edge -1 is the side face."""
    lk = look if callable(look) else lambda i: look
    ps.solid(B, [[(x, y, z) for y, z in prof] for x in (-w, w)], lambda k, i: lk(i), (True, True))


def side(B, x, prof, look):
    for s in (-1, 1):
        ps.face(B, [(s * x, y, z) for y, z in prof], look, (s, 0, 0))


def tyre(B, y, n, hi):
    for s in (-1, 1):
        x0, x1 = sorted((s * 0.36, s * 0.64))
        ps.xcyl(B, y, R, R, x0, x1, DARK, n, (True, True), -n / 4)
        ps.face(B, ps.circle((s * 0.646, y, R), 0.60 * R, n, "x"), RIM, (s, 0, 0))
        if hi:
            ps.face(B, ps.circle((s * 0.650, y, R), 0.42 * R, 10, "x"), ("grey_mid", ps.ONE), (s, 0, 0))
            ps.face(B, ps.circle((s * 0.654, y, R), 0.20 * R, 8, "x"), DARK, (s, 0, 0))
            for k in range(n):                                                  # tread blocks
                a = 2 * math.pi * (k + 0.5) / n
                c, t = math.cos(a), math.sin(a)
                if R + 0.37 * t > 0.03:
                    p = lambda x, v: (s * x, y + (R + 0.006) * c - v * t, R + (R + 0.006) * t + v * c)
                    ps.face(B, [p(0.48, -0.02), p(0.65, 0.01), p(0.65, 0.05), p(0.48, 0.02)], MESH, (0, c, t))


def cab(P):
    # base with a cut-back front, the glass house leaning in at the front, the roof with its lamp rack
    slab(P.md, W, [(-1.62, 0.46), (-0.20, 0.46), (-0.14, 0.98), (-1.54, 0.98)], ORANGE)
    slab(P.md, W - 0.02, [(-1.54, 0.98), (-0.16, 0.98), (-0.18, 1.86), (-1.38, 1.86)], GLASS)
    slab(P.md, W + 0.02, [(-1.44, 1.86), (-0.12, 1.86), (-0.12, 1.93), (-1.44, 1.93)], ORANGE)
    slab(P.md, W - 0.08, [(-1.38, 1.93), (-0.16, 1.93), (-0.22, 2.08), (-1.28, 2.08)], lambda i: ORANGE if i == 2 else MESH)
    for a, b in (((-1.555, 0.98), (-1.40, 1.86)), ((-0.24, 0.98), (-0.25, 1.86)), ((-1.17, 0.98), (-1.13, 1.86))):       # door frame
        side(P.hi, W - 0.012, [a, (a[0] + 0.07, a[1]), (b[0] + 0.07, b[1]), b], DARK)
    side(P.hi, W - 0.010, [(-1.54, 0.98), (-0.17, 0.98), (-0.17, 1.05), (-1.53, 1.05)], DARK)
    side(P.hi, W - 0.010, [(-1.40, 1.79), (-0.18, 1.79), (-0.18, 1.86), (-1.40, 1.86)], DARK)
    side(P.md, W + 0.006, [(-1.44, 0.46), (-0.60, 0.46), (-0.72, 0.70), (-0.86, 0.78), (-1.20, 0.78), (-1.34, 0.70)], MESH)   # wheel arch
    front = lambda x0, x1, z0, z1, look, k: ps.face(P.hi, [(x, -1.54 + 0.16 * (z - 0.98) / 0.88 - k, z) for x, z in ((x0, z0), (x1, z0), (x1, z1), (x0, z1))], look, (0, -1, 0))
    for x in (-0.55, 0.55):
        front(x - 0.035, x + 0.035, 0.98, 1.86, DARK, 0.006)
    front(-0.02, 0.0, 1.35, 1.84, DARK, 0.02)                                     # wiper
    ps.face(P.md, [(-0.42, -1.60, 0.62), (0.42, -1.60, 0.62), (0.42, -1.56, 0.94), (-0.42, -1.56, 0.94)], MESH, (0, -1, 0))
    for x in (-0.50, -0.36, 0.36, 0.50):                                            # work lamps under the roof edge
        ps.box(P.hi, x - 0.055, x + 0.055, -1.50, -1.44, 1.76, 1.86, STEEL, bottom=True)
    for s in (-1, 1):
        ps.box(P.hi, *sorted((s * 0.70, s * 0.80)), -1.40, -1.36, 1.38, 1.62, DARK, bottom=True)       # mirrors
        ps.box(P.hi, *sorted((s * 0.56, s * 0.72)), -1.40, -1.37, 1.58, 1.61, DARK, bottom=True)
    for y in (-1.00, -0.50):                                                       # amber lamps in the rack
        side(P.md, W - 0.074, [(y - 0.09, 1.97), (y + 0.09, 1.97), (y + 0.09, 2.03), (y - 0.09, 2.03)], AMBER)
    for x in (-0.28, 0.28):
        ps.face(P.md, [(x - 0.12, -1.365, 1.97), (x + 0.12, -1.365, 1.97), (x + 0.12, -1.335, 2.04), (x - 0.12, -1.335, 2.04)], AMBER, (0, -1, 0))
    for x in (-0.3, 0.3):
        ps.face(P.hi, [(x - 0.1, -0.165, 1.97), (x + 0.1, -0.165, 1.97), (x + 0.1, -0.185, 2.04), (x - 0.1, -0.185, 2.04)], AMBER, (0, 1, 0))


def engine(P):
    slab(P.md, W, [(0.18, 0.54), (1.66, 0.54), (1.66, 1.36), (1.60, 1.41), (0.24, 1.41), (0.18, 1.36)], ORANGE)
    side(P.md, W + 0.006, [(0.40, 0.54), (1.24, 0.54), (1.12, 0.70), (0.98, 0.80), (0.66, 0.80), (0.52, 0.70)], MESH)
    side(P.md_only, W + 0.006, [(0.30, 0.86), (1.56, 0.86), (1.56, 1.24), (0.30, 1.24)], MESH)
    for a, b in ((0.28, 0.46), (0.54, 0.90), (0.94, 1.30), (1.38, 1.56)):                                              # side screens
        side(P.hi, W + 0.006, [(a, 0.86), (b, 0.86), (b, 1.25), (a, 1.25)], MESH)
    side(P.hi, W + 0.006, [(0.26, 1.30), (1.58, 1.30), (1.58, 1.33), (0.26, 1.33)], DARK)
    ps.face(P.md, [(-0.42, 1.665, 0.66), (0.42, 1.665, 0.66), (0.42, 1.665, 1.26), (-0.42, 1.665, 1.26)], MESH, (0, 1, 0))
    for s in (-1, 1):
        x = sorted((s * 0.46, s * 0.57))
        ps.face(P.hi, [(x[0], 1.666, 1.18), (x[1], 1.666, 1.18), (x[1], 1.666, 1.32), (x[0], 1.666, 1.32)], RED, (0, 1, 0))
    ps.cyl(P.hi, 0.32, 0.50, [(0.05, 1.41), (0.05, 1.52), (0.09, 1.53), (0.09, 1.72), (0.05, 1.75)], DARK, 8)            # exhaust and air intake
    ps.cyl(P.hi, -0.30, 0.46, [(0.05, 1.41), (0.05, 1.52), (0.10, 1.53), (0.10, 1.64)], STEEL, 8)
    ps.box(P.md, -0.16, 0.16, -0.20, 0.20, 0.40, 0.92, MESH, bottom=True)                                              # the joint
    for x in (-0.26, 0.26):
        ps.box(P.hi, x - 0.03, x + 0.03, -0.20, 0.20, 0.62, 0.68, STEEL, bottom=True)
    ps.box(P.hi, -0.22, 0.22, 1.66, 1.86, 0.44, 0.58, MESH, bottom=True)                                                # rear hitch


def blade(P):
    """Curved mouldboard on push arms, its top rolled forward, steel cutting edge, orange corner markers."""
    arc = [(-1.98, 0.02), (-1.90, 0.18), (-1.88, 0.36), (-1.93, 0.52), (-2.03, 0.62)]
    for a, b in zip(arc, arc[1:]):
        for look, k, n in ((ORANGE, 0.0, -1), (ORANGE, 0.03, 1)):
            f = ps.face(P.md, [(-0.76, a[0] + k, a[1]), (0.76, a[0] + k, a[1]), (0.76, b[0] + k, b[1]), (-0.76, b[0] + k, b[1])], look, (0, n, 0))
            f.smooth = True
    ps.box(P.hi, -0.77, 0.77, -2.00, -1.965, 0.0, 0.09, STEEL, bottom=True)
    ps.box(P.md, -0.30, 0.30, -1.86, -1.58, 0.28, 0.40, MESH, bottom=True)
    for x in (-0.52, -0.18, 0.18, 0.52):
        ps.face(P.hi, [(x, -1.845, 0.06), (x + 0.03, -1.845, 0.06), (x + 0.03, -1.875, 0.56), (x, -1.875, 0.56)], DARK, (0, 1, 0))
    for x in (-0.74, 0.74):
        ps.box(P.hi, x - 0.012, x + 0.012, -1.98, -1.956, 0.60, 1.00, AMBER)


def sidewalk_plow(P):
    cab(P)
    engine(P)
    blade(P)
    for y in AXLES:
        tyre(P.md_only, y, 8, False)
        tyre(P.hi, y, 16, True)
    ps.box(P.lo_only, -W, W, -1.55, -0.15, 0.0, 0.98, ORANGE)
    ps.box(P.lo_only, -W, W, -1.45, -0.15, 0.98, 2.05, GLASS)
    ps.box(P.lo_only, -W, W, 0.0, 1.66, 0.0, 1.41, ORANGE)
    ps.face(P.lo_only, [(-0.76, -1.95, 0.0), (0.76, -1.95, 0.0), (0.76, -1.95, 0.6), (-0.76, -1.95, 0.6)], ORANGE, (0, -1, 0))


if __name__ == "__main__":
    pk.run(HERE, {"sidewalk_plow": sidewalk_plow}, None, family="vehicles", name="plow")
