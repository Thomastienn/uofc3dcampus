"""STR_EEEL_ARCHES: the five low stone arches in the planting of the EEEL south plaza (by OSM
node/10139147845) and the canopy walkway on the building's north side (OSM way/1041852407).
Geometry measured from Apple Look Around panoramas (view only, nothing stored), about 0.5 m.

    flatpak run org.blender.Blender -b --factory-startup --python /abs/models/STR_EEEL_ARCHES/build.py

Frame: +X east, +Y north, +Z up, metres; origin = centroid_latlon (the OSM node).
"""

import math
import os
import random
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "_tools"))
import outdoor as od  # noqa: E402

CODE = os.environ.get("MK_CODE") or os.path.basename(HERE)
ORIGIN = (51.08075, -114.12992)
SPAN, RISE, THICK = 4.7, 1.4, 0.62
R = ((SPAN / 2) ** 2 + RISE ** 2) / (2 * RISE)
ZC = RISE - R
# east foot x, south face y [seen]: three staggered north of the shared street, two further east (rougher fit)
ARCHES = ((0.05, -0.30), (1.9, 1.28), (-0.5, 3.15), (22.1, -1.35), (20.5, 0.35))
SLATE, DARK, TAN, RUST = (0.42, 0.44, 0.45), (0.16, 0.17, 0.17), (0.62, 0.52, 0.36), (0.50, 0.28, 0.15)
# canopy walkway: posts, roof extent and terrace [seen]; roof size also OSM (about 24 x 6 m)
CX0, CX1, WALL_Y, ROOF_Y = -25.0, 0.0, 53.1, 59.5
POSTS = (-22.3, -19.2, -16.0, -12.8, -9.6, -6.5, -2.8)
POST_Y, DECK, SOFFIT, TOP = 58.7, 1.2, 5.4, 6.1
BRICK, WHITE, GREY, WOOD = (0.27, 0.27, 0.28), (0.82, 0.83, 0.83), (0.62, 0.64, 0.66), (0.55, 0.36, 0.18)


def band(B, rng, xc, y0, y1, r_out, r_in, n, tint, jit):
    """Concentric course of an arch as `n` stones: circle arcs about (xc, ZC), cut off just under ground."""
    low = -0.1 - (y0 % 0.1) / 2 - (r_out % 0.1) / 7          # each course ends at its own depth under ground

    def arc(r):
        a = math.asin((low - ZC) / r)
        return [(xc + r * math.cos(t), ZC + r * math.sin(t)) for t in (a + (math.pi - 2 * a) * i / n for i in range(n + 1))]
    O = arc(r_out)
    I = arc(r_in) if r_in else [(O[0][0] + (O[n][0] - O[0][0]) * i / n, low) for i in range(n + 1)]
    for i in range(n):
        k = 1 + rng.uniform(-jit, jit)
        c = tuple(v * k for v in tint)
        o0, o1, i0, i1 = O[i], O[i + 1], I[i], I[i + 1]
        for y, s in ((y0, -1), (y1, 1)):
            od.face(B, [(p[0], y, p[1]) for p in (i0, o0, o1, i1)], c, (0, s, 0))
        mx, mz = (o0[0] + o1[0]) / 2 - xc, (o0[1] + o1[1]) / 2 - ZC
        od.face(B, [(o0[0], y0, o0[1]), (o1[0], y0, o1[1]), (o1[0], y1, o1[1]), (o0[0], y1, o0[1])], c, (mx, 0, mz))
        if r_in:
            od.face(B, [(i0[0], y0, i0[1]), (i1[0], y0, i1[1]), (i1[0], y1, i1[1]), (i0[0], y1, i0[1])], c, (-mx, 0, -mz))
        for p, q, end in ((o0, i0, i == 0), (o1, i1, i == n - 1)):
            if end and r_in:
                od.face(B, [(p[0], y0, p[1]), (p[0], y1, p[1]), (q[0], y1, q[1]), (q[0], y0, q[1])], c, (p[0] - xc, 0, -1))


def arches(B):
    rng = random.Random(7)
    for xe, ys in ARCHES:
        xc, y1 = xe - SPAN / 2, ys + THICK
        band(B, rng, xc, ys, y1, R, R - 0.17, 13, SLATE, 0.18)                       # slate slab coping
        band(B, rng, xc, ys + 0.05, y1 - 0.05, R - 0.15, R - 0.36, 18, DARK, 0.3)    # dark thin courses
        band(B, rng, xc, ys + 0.07, y1 - 0.07, R - 0.34, R - 0.55, 14, TAN, 0.2)
        band(B, rng, xc, ys + 0.08, y1 - 0.08, R - 0.53, R - 0.75, 11, TAN, 0.25)
        band(B, rng, xc, ys + 0.09, y1 - 0.09, R - 0.73, 0, 6, RUST, 0.2)            # brown infill


def stairs(B, x0, x1):
    """Six steps up to the walk from the north, as one open-bottomed shell."""
    tint = (0.46, 0.46, 0.47)
    ys = [60.4 - 0.35 * i for i in range(6)] + [WALL_Y]
    z = -0.4
    for i in range(6):
        h, a, b = 0.2 * (i + 1), ys[i], ys[i + 1]
        od.face(B, [(x0, a, z), (x1, a, z), (x1, a, h), (x0, a, h)], tint, (0, 1, 0))
        od.face(B, [(x0, a, h), (x1, a, h), (x1, b, h), (x0, b, h)], tint, (0, 0, 1))
        for x, s in ((x0, -1), (x1, 1)):
            od.face(B, [(x, a, -0.4), (x, b, -0.4), (x, b, h), (x, a, h)], tint, (s, 0, 0))
        z = h
    od.face(B, [(x0, WALL_Y, -0.4), (x1, WALL_Y, -0.4), (x1, WALL_Y, z), (x0, WALL_Y, z)], tint, (0, -1, 0))


def canopy(B):
    # raised walk with a stepped slate-brick ledge toward 32 Ave
    for i, (z0, z1) in enumerate(((-0.4, 0.4), (0.4, 0.8), (0.8, DECK))):
        d = 0.02 * i
        od.box(B, -24.0 + d, -1.8 - d, WALL_Y + d, 60.4 - 0.3 * i, z0 - d, z1, tuple(v * (1 + 0.12 * i) for v in BRICK), bottom=i > 0)
    stairs(B, -26.8, -23.99)
    stairs(B, -1.81, 1.2)
    od.box(B, CX0, CX1, WALL_Y, ROOF_Y, SOFFIT, TOP, WHITE, bottom=True, under=WOOD)
    for x in POSTS:
        od.box(B, x - 0.14, x + 0.14, POST_Y - 0.14, POST_Y + 0.14, DECK - 0.02, SOFFIT + 0.02, GREY)


def build(B):
    arches(B)
    canopy(B)


def main(render=True):
    return od.pipeline(
        CODE, HERE, ORIGIN, "node/10139147845", build, TOP,
        {"overview": ((16.0, -18.0, 8.0), (3.0, 2.0, 0.5), 35.0), "canopy": ((-34.0, 78.0, 6.0), (-12.0, 57.0, 2.5), 35.0)},
        {"name": "EEEL stone arches and north canopy walkway", "osm_ways": {"canopy": "way/1041852407"},
         "note": "measured from Apple Look Around (view only), about 0.5 m; glass wind screen of the canopy not modelled"},
        render=render)


if __name__ == "__main__":
    main()
