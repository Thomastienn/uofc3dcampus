"""STR_ENG_COURT: the Engineering south courtyard: the charcoal block terrace wall with its sloped stair wing,
two grey service doors, face-mounted cable railing and grass bank (OSM steps way/492187652 run behind the wing,
not seen, not modelled), and 45 m south-west the curved concrete seat walls with grey slats.
Positions from Esri imagery + OSM + 1 m LiDAR, sizes from Apple Look Around (view only); refpack/REFS.md.

    flatpak run org.blender.Blender -b --factory-startup --python /abs/models/STR_ENG_COURT/build.py

Frame: +X east, +Y north, +Z up, metres; origin = centroid_latlon, on the terrace wall. The viewer puts z = 0 at its
16 m terrain at the origin (3.71 m above datum), so wall heights are real (LiDAR) heights minus Z0: the terrace top
then meets ENG's floor 01 (6.2 m). Seat walls sit on the viewer terrain (od.ground).
"""

import math
import os
import random
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "_tools"))
import mktiers as mt  # noqa: E402
import outdoor as od  # noqa: E402

CODE = os.environ.get("MK_CODE") or os.path.basename(HERE)
ORIGIN = (51.07993, -114.13171)
SEAT_REF = (51.07953, -114.13200)
# colours sampled from the Look Around views (sRGB)
BLOCK, TOPC, DOOR, METAL = (0.34, 0.36, 0.37), (0.62, 0.62, 0.60), (0.30, 0.33, 0.34), (0.62, 0.64, 0.66)
GLASS, CONC, SLAT, GRASS = (0.12, 0.13, 0.14), (0.70, 0.70, 0.71), (0.38, 0.38, 0.37), (0.24, 0.30, 0.13)
Z0 = 3.71                       # viewer terrain at ORIGIN above datum (data/terrain.json); LiDAR heights below are above datum
# wall: face x, back x (ENG's OSM edge is x = 0); y of wing foot, wing head, step down to the terrace, south end
FX, BX = -1.15, -0.05
Y_FOOT, Y_HEAD, Y_WING, Y_END = 6.65, 0.0, -1.9, -25.0
ZB = 2.0 - Z0                   # wall foot, below the walk everywhere


def walk(y):
    """Walk at the wall foot (LiDAR 2.1 m north of y 0 to 2.8 m at y -24)."""
    return 2.15 - 0.026 * min(y, 0.0) - Z0


def terrace(y):
    """Terrace deck = wall top south of the wing (LiDAR 6.3 m at y -4 to 5.5 m at y -24)."""
    return 6.3 + 0.0375 * min(y + 4.0, 0.0) - Z0


TOP_H, FOOT_H = walk(0) + 5.25, walk(Y_FOOT) + 1.0     # stair-head block, wing foot [seen, door scale]
RAIL = 1.05
BANK = ((-6.5, -1.5, 0.0), (-12.0, -4.3, 1.3), (-17.0, -5.0, 2.0), (-22.0, -5.0, 2.4), (Y_END, -4.5, 2.5))  # y, toe x, height over walk
# seat walls, metres from SEAT_REF: path, slatted segment range [seen]
SEATS = (
    (((10.4, -6.9), (10.4, -5.7), (10.25, -4.8), (10.0, -3.7), (9.55, -2.5), (9.35, -1.9), (9.25, -1.4)), (1, 4)),
    (((5.4, -2.3), (6.2, -2.45), (7.1, -2.25), (7.9, -1.7), (8.3, -1.35)), (0, 3)),
    (((3.0, 3.2), (4.6, 2.4), (5.6, 2.0), (7.8, 1.8), (9.7, 1.7), (11.1, 1.8), (12.6, 1.8)), (2, 4)),
    (((0.0, 10.4), (2.3, 11.9), (4.6, 13.0)), (0, 1)),
    (((-8.6, -5.1), (-7.3, -1.2), (-5.7, 3.9)), None),        # at the foot of the west bank
    (((-7.1, 9.7), (-9.5, 16.8)), None),
    (((1.2, -5.8), (3.1, -9.5), (5.0, -11.4), (7.1, -12.7)), (1, 2)),   # lower lens, against the treed lawn
)


def clip(poly, z0, z1):
    """(y, z) polygon cut to the band z0 <= z <= z1 (convex in, convex out)."""
    for f in (lambda p: p[1] - z0, lambda p: z1 - p[1]):
        out = []
        for a, b in zip(poly, poly[1:] + poly[:1]):
            fa, fb = f(a), f(b)
            if fa >= 0:
                out.append(a)
            if fa * fb < 0:
                t = fa / (fa - fb)
                out.append((a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t))
        poly = out
    return poly if len(poly) > 2 else []


def wall(B):
    """Block wall in 0.2 m courses, each shaded a little apart; the back only where it stands above the deck."""
    segs = ((Y_END, terrace(Y_END), Y_WING, terrace(Y_WING), False), (Y_WING, TOP_H, Y_HEAD, TOP_H, True),
            (Y_HEAD, TOP_H, Y_FOOT, FOOT_H, True))
    rng = random.Random(3)
    z = ZB
    while z < TOP_H - 1e-3:
        k = 1 + rng.uniform(-0.1, 0.1)
        tint = tuple(v * k for v in BLOCK)
        for ya, za, yb, zb, back in segs:
            q = clip([(ya, ZB), (yb, ZB), (yb, zb), (ya, za)], z, min(z + 0.2, TOP_H))
            for x, s in ((FX, -1), (BX, 1)) if back else ((FX, -1),):
                if q:
                    od.face(B, [(x, y, h) for y, h in q], tint, (s, 0, 0))
        z += 0.2
    for ya, za, yb, zb, _ in segs:
        n = (0, -(zb - za), yb - ya)
        od.face(B, [(FX, ya, za), (BX, ya, za), (BX, yb, zb), (FX, yb, zb)], TOPC, n)
    for y, z1, s in ((Y_END, terrace(Y_END), -1), (Y_FOOT, FOOT_H, 1)):
        od.face(B, [(FX, y, ZB), (BX, y, ZB), (BX, y, z1), (FX, y, z1)], BLOCK, (0, s, 0))
    od.face(B, [(FX, Y_WING, terrace(Y_WING)), (BX, Y_WING, terrace(Y_WING)), (BX, Y_WING, TOP_H), (FX, Y_WING, TOP_H)],
            BLOCK, (0, -1, 0))


def doors(B):
    """Single and double steel door [seen n4, w2], 2.2 m, narrow vision slots."""
    z0 = walk(0)
    for y0, y1, slots in ((-2.47, -1.47, (-2.0,)), (-0.92, 0.58, (-0.5, 0.25))):
        od.box(B, FX - 0.04, FX + 0.02, y0, y1, z0 - 0.1, z0 + 2.2, DOOR)
        with mt.tier(B, "md"):
            for c in slots:
                od.face(B, [(FX - 0.055, c - 0.05, z0 + 1.2), (FX - 0.055, c + 0.05, z0 + 1.2),
                            (FX - 0.055, c + 0.05, z0 + 1.95), (FX - 0.055, c - 0.05, z0 + 1.95)], GLASS, (-1, 0, 0))
        with mt.tier(B, "hi"):
            od.box(B, FX - 0.08, FX - 0.04, y1 - 0.2, y1 - 0.14, z0 + 0.95, z0 + 1.15, METAL, bottom=True)


def railing(B):
    """Face-mounted posts leaning a little out over the walk, eight cables and a top rail [seen n3, t3, w2]."""
    ya, yb = Y_WING - 0.3, Y_END + 0.3
    lean = lambda y, t: (FX - 0.05 - 0.12 * t, terrace(y) - 0.3 + (RAIL + 0.3) * t)
    with mt.tier(B, "md"):
        n = round((ya - yb) / 1.6)
        for k in range(n + 1):
            y = ya - (ya - yb) * k / n
            q = lambda x, z: [(x - 0.025, y - 0.025, z), (x + 0.025, y - 0.025, z), (x + 0.025, y + 0.025, z), (x - 0.025, y + 0.025, z)]
            od.hexa(B, q(*lean(y, 0)), q(*lean(y, 1)), METAL)
    with mt.tier(B, "hi"):
        for i in range(9):
            t = (0.3 + 0.11 + i * 0.11) / (RAIL + 0.3)
            w = 0.045 if i == 8 else 0.012
            (xa, za), (xb, zb) = lean(ya, t), lean(yb, t)
            od.bar(B, (xa, ya, za - w / 2), (xb, yb, zb - w / 2), w, w, METAL)


def bank(B):
    """Grass bank against the south part of the wall, toe from LiDAR, height from the photos."""
    for (ya, xa, ha), (yb, xb, hb) in zip(BANK, BANK[1:]):
        od.face(B, [(xa, ya, walk(ya) - 0.3), (FX + 0.03, ya, walk(ya) + ha), (FX + 0.03, yb, walk(yb) + hb),
                    (xb, yb, walk(yb) - 0.3)], GRASS, (-0.4, 0, 1))
    y, x, h = BANK[-1]
    od.face(B, [(x, y, walk(y) - 0.3), (FX + 0.03, y, walk(y) - 0.3), (FX + 0.03, y, walk(y) + h)], GRASS, (0, -1, 0))


def seats(B):
    ox, oy = od.offset(ORIGIN, SEAT_REF)
    g = lambda p: od.ground(ORIGIN, *p)
    for path, slats in SEATS:
        pts = [(ox + x, oy + y) for x, y in path]
        # concrete as one mitred strip: left and right edge point at every vertex of the path
        unit = lambda p, q: ((q[0] - p[0]) / math.dist(p, q), (q[1] - p[1]) / math.dist(p, q))
        d = [unit(p, q) for p, q in zip(pts, pts[1:])]
        d = [d[0]] + d + [d[-1]]
        sides = []
        for i, p in enumerate(pts):
            u, v = d[i], d[i + 1]
            m = (-(u[1] + v[1]), u[0] + v[0])
            k = 0.225 / ((-m[0] * u[1] + m[1] * u[0]) / math.hypot(*m)) / math.hypot(*m)
            sides.append(((p[0] + m[0] * k, p[1] + m[1] * k), (p[0] - m[0] * k, p[1] - m[1] * k)))
        z = [g(p) for p in pts]
        for i, ((l0, r0), (l1, r1)) in enumerate(zip(sides, sides[1:])):
            a, b, u = pts[i], pts[i + 1], d[i + 1]
            za, zb = z[i], z[i + 1]
            for p, q, side in ((l0, l1, 1), (r0, r1, -1)):
                od.face(B, [(*p, za - 0.3), (*q, zb - 0.3), (*q, zb + 0.45), (*p, za + 0.45)], CONC, (-u[1] * side, u[0] * side, 0))
            od.face(B, [(*l0, za + 0.45), (*l1, zb + 0.45), (*r1, zb + 0.45), (*r0, za + 0.45)], CONC, (0, 0, 1))
            for (l, r), end, s, ze in ((sides[0], i == 0, -1, za), (sides[-1], i == len(pts) - 2, 1, zb)):
                if end:
                    od.face(B, [(*l, ze - 0.3), (*r, ze - 0.3), (*r, ze + 0.45), (*l, ze + 0.45)], CONC, (u[0] * s, u[1] * s, 0))
            if slats and slats[0] <= i < slats[1]:
                L = math.dist(a, b)
                with mt.tier(B, "hi"):
                    for k in range(int(L / 0.14)):                  # planks laid across the wall top
                        p, q = ((a[0] + u[0] * t, a[1] + u[1] * t, za + (zb - za) * t / L + 0.442) for t in (k * 0.14 + 0.02, k * 0.14 + 0.13))
                        od.bar(B, p, q, 0.52, 0.07, SLAT)


def build(B):
    wall(B)
    doors(B)
    railing(B)
    bank(B)
    seats(B)


def main(render=True):
    eye = lambda x, y: (x, y, od.ground(ORIGIN, x, y) + 1.6)
    return od.pipeline(
        CODE, HERE, ORIGIN, "way/492187652", build, TOP_H + 0.1,
        {"overview": ((-18.0, -4.0, 7.0), (-1.0, -6.0, 1.0), 30.0),
         "wall_w2": ((-14.7, -7.8, walk(-7.8) + 1.7), (-1.15, -4.5, -0.3), 18.0),
         "wall_n3": ((-5.0, 1.5, walk(1.5) + 1.7), (-1.6, -16.0, 0.5), 18.0),
         "seats_p1": (eye(-16.8, -44.5), (-19.0, -30.0, 0.0), 18.0),
         "seats_q1": (eye(-8.4, -49.5), (-14.0, -40.0, -0.5), 18.0)},
        {"name": "Engineering south courtyard: terrace wall and seat walls",
         "note": "positions from imagery/OSM/LiDAR, sizes from Apple Look Around (view only), about 0.5 m; "
                 "stairs behind the wing and the west bank stairs not modelled"},
        render=render)


if __name__ == "__main__":
    main()
