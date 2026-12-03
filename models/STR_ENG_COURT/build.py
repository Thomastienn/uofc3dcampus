"""STR_ENG_COURT: the Engineering south courtyard: the charcoal block terrace wall with its stair wing,
service doors, leaning wire fence and grass bank (OSM steps way/492187652 run behind it), and 65 m
south-west the curved concrete seat walls with grey slats beside the walk.
Geometry measured from Apple Look Around panoramas (view only, nothing stored), about 0.5-1 m.

    flatpak run org.blender.Blender -b --factory-startup --python /abs/models/STR_ENG_COURT/build.py

Frame: +X east, +Y north, +Z up, metres; origin = centroid_latlon, on the terrace wall.
"""

import math
import os
import random
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "_tools"))
import outdoor as od  # noqa: E402

CODE = os.environ.get("MK_CODE") or os.path.basename(HERE)
ORIGIN = (51.07993, -114.13171)
SEAT_REF = (51.07953, -114.13200)
BLOCK, CAP, DOOR, METAL = (0.27, 0.27, 0.28), (0.55, 0.56, 0.56), (0.32, 0.34, 0.35), (0.60, 0.63, 0.66)
CONC, SLAT, GRASS = (0.68, 0.68, 0.66), (0.40, 0.38, 0.36), (0.24, 0.33, 0.12)
# wall: face x, back x (ENG's OSM edge is x = 0, so no overlap); y of stair foot, stair top, wing end, wall end [seen]
FX, BX = -1.15, -0.05
Y_FOOT, Y_HEAD, Y_WING, Y_END = 6.65, -0.8, -1.9, -22.0
FOOT_H, TOP_H, TERRACE = 0.9, 5.6, 4.4
BANK = ((-7.0, -1.3, 0.0), (-12.0, -4.3, 1.4), (-17.0, -5.0, 2.8), (-22.0, -5.0, 3.9), (-27.0, -4.0, 0.0))  # y, toe x, height
# seat walls, metres from SEAT_REF: path, slatted y- or x-range [seen]
SEATS = (
    (((10.4, -6.9), (10.4, -5.7), (10.25, -4.8), (10.0, -3.7), (9.55, -2.5), (9.35, -1.9), (9.25, -1.4)), (1, 4)),
    (((5.4, -2.3), (6.2, -2.45), (7.1, -2.25), (7.9, -1.7), (8.3, -1.35)), (0, 3)),
    (((3.0, 3.2), (4.6, 2.4), (5.6, 2.0), (7.8, 1.8), (9.7, 1.7), (11.1, 1.8), (12.6, 1.8)), (2, 4)),
    (((0.0, 10.4), (2.3, 11.9), (4.6, 13.0)), (0, 1)),
    (((-8.6, -5.1), (-7.3, -1.2), (-5.7, 3.9)), None),        # at the foot of the west bank
    (((-7.1, 9.7), (-9.5, 16.8)), None),
)


def wing_top(y):
    return TOP_H if y <= Y_HEAD else FOOT_H + (TOP_H - FOOT_H) * (Y_FOOT - y) / (Y_FOOT - Y_HEAD)


def courses(B, rng, ya, top):
    """Block courses 0.4 m high on the wall face from y=ya southward, each shaded a little apart."""
    z = -0.3
    while z < TOP_H - 1e-3:
        yb = Y_END if z < TERRACE - 1e-3 else Y_WING
        k = 1 + rng.uniform(-0.12, 0.12)
        tint = tuple(v * k for v in BLOCK)
        nz = min(z + 0.4, TERRACE if z < TERRACE - 1e-3 else TOP_H)
        # north end of this course: where the slope drops below its bottom / top
        end = lambda h: ya if top(ya) >= h else Y_FOOT - (h - FOOT_H) * (Y_FOOT - Y_HEAD) / (TOP_H - FOOT_H)
        n0, n1 = end(z), end(nz)
        side = [(yb, z), (n0, z), (n1, nz), (yb, nz)]
        for x, s in ((FX, -1), (BX, 1)):
            od.face(B, [(x, y, h) for y, h in side], tint, (s, 0, 0))
        for y, s in ((yb, -1), (None, 1)):
            q = [(y, z), (y, nz)] if y is not None else [(n0, z), (n1, nz)]
            od.face(B, [(FX, q[0][0], q[0][1]), (BX, q[0][0], q[0][1]), (BX, q[1][0], q[1][1]), (FX, q[1][0], q[1][1])], tint,
                    (0, s, 0.5 if s > 0 else 0))
        z = nz


def terrace(B):
    rng = random.Random(3)
    courses(B, rng, Y_FOOT, wing_top)
    cap = lambda a, b: od.bar(B, (FX + 0.55, a, wing_top(a) - 0.02), (FX + 0.55, b, wing_top(b) - 0.02), 1.16, 0.12, CAP)
    cap(Y_FOOT + 0.03, Y_HEAD)
    od.bar(B, (FX + 0.55, Y_HEAD + 0.03, TOP_H - 0.03), (FX + 0.55, Y_WING - 0.03, TOP_H - 0.03), 1.14, 0.12, CAP)
    od.box(B, FX - 0.06, BX + 0.02, Y_END - 0.03, Y_WING, TERRACE - 0.02, TERRACE + 0.1, CAP, bottom=True)
    for y0, y1 in ((-0.74, 1.16), (-2.47, -1.4)):                                    # grey service doors
        od.box(B, FX - 0.04, FX + 0.02, y0, y1, -0.1, 2.24, DOOR)
        od.box(B, FX - 0.07, FX - 0.03, y0 + 0.2, y0 + 0.26, 1.2, 1.6, METAL, bottom=True)
    # fence: posts leaning out over the wall, five wires and a top rail
    lean = lambda t: (FX + 0.1 - 0.28 * t, TERRACE + 0.08 + 1.1 * t)
    for k in range(13):
        y = Y_WING - 0.4 - 1.57 * k
        q = lambda x, z: [(x - 0.03, y - 0.03, z), (x + 0.03, y - 0.03, z), (x + 0.03, y + 0.03, z), (x - 0.03, y + 0.03, z)]
        od.hexa(B, q(*lean(-0.08)), q(*lean(1)), METAL)
    for t, w in ((0.17, 0.02), (0.34, 0.02), (0.5, 0.02), (0.67, 0.02), (0.84, 0.02), (1.0, 0.07)):
        x, z = lean(t)
        od.box(B, x - w / 2, x + w / 2, Y_END + 0.6, Y_WING - 0.38, z - w / 2, z + w / 2, METAL, bottom=True)
    # grass bank against the south part of the wall
    for (ya, xa, ha), (yb, xb, hb) in zip(BANK, BANK[1:]):
        od.face(B, [(xa, ya, -0.15), (FX + 0.03, ya, ha), (FX + 0.03, yb, hb), (xb, yb, -0.15)], GRASS, (-0.4, 0, 1))


def seats(B):
    ox, oy = od.offset(ORIGIN, SEAT_REF)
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
        for i, ((l0, r0), (l1, r1)) in enumerate(zip(sides, sides[1:])):
            a, b, u = pts[i], pts[i + 1], d[i + 1]
            for p, q, side in ((l0, l1, 1), (r0, r1, -1)):
                od.face(B, [(*p, -0.3), (*q, -0.3), (*q, 0.46), (*p, 0.46)], CONC, (-u[1] * side, u[0] * side, 0))
            od.face(B, [(*l0, 0.46), (*l1, 0.46), (*r1, 0.46), (*r0, 0.46)], CONC, (0, 0, 1))
            for (l, r), end, s in ((sides[0], i == 0, -1), (sides[-1], i == len(pts) - 2, 1)):
                if end:
                    od.face(B, [(*l, -0.3), (*r, -0.3), (*r, 0.46), (*l, 0.46)], CONC, (u[0] * s, u[1] * s, 0))
            if slats and slats[0] <= i < slats[1]:
                L = math.dist(a, b)
                for k in range(int(L / 0.14)):                  # planks laid across the wall top
                    p, q = ((a[0] + u[0] * t, a[1] + u[1] * t, 0.452) for t in (k * 0.14 + 0.02, k * 0.14 + 0.13))
                    od.bar(B, p, q, 0.52, 0.07, SLAT)


def build(B):
    terrace(B)
    seats(B)


def main(render=True):
    return od.pipeline(
        CODE, HERE, ORIGIN, "way/492187652", build, TOP_H + 0.1,
        {"overview": ((-18.0, -4.0, 7.0), (-1.0, -6.0, 2.0), 30.0), "seats": ((-4.0, -62.0, 9.0), (-16.0, -43.0, 0.3), 35.0)},
        {"name": "Engineering south courtyard: terrace wall and seat walls",
         "note": "measured from Apple Look Around (view only), about 0.5-1 m; west bank stairs and handrails not modelled"},
        render=render)


if __name__ == "__main__":
    main()
