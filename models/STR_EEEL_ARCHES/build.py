"""STR_EEEL_ARCHES: the five low stone arches in the planting of the EEEL south plaza (by OSM
node/10139147845) and the canopy walkway on the building's north side (OSM way/1041852407).
Geometry measured from Apple Look Around panoramas (view only, kept outside the repo) and LiDAR, about 0.5 m.

    flatpak run org.blender.Blender -b --factory-startup --python /abs/models/STR_EEEL_ARCHES/build.py

Frame: +X east, +Y north, +Z up, metres; origin = centroid_latlon (the OSM node).
"""

import math
import os
import random
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "_tools"))
import mktiers as mt  # noqa: E402
import modelkit as mk  # noqa: E402
import outdoor as od  # noqa: E402

CODE = os.environ.get("MK_CODE") or os.path.basename(HERE)
ORIGIN = (51.08075, -114.12992)
SPAN, RISE, THICK = 4.7, 1.4, 0.62
R = ((SPAN / 2) ** 2 + RISE ** 2) / (2 * RISE)
ZC = RISE - R
# east foot x, south face y [seen; sat + LiDAR]: three staggered north of the shared street, two further east
# (east pair placed from the LiDAR hump at x 17-24 and the satellite, about 1 m)
ARCHES = ((0.05, -0.30), (1.9, 1.28), (-0.5, 3.15), (23.3, -1.35), (21.7, 0.35))
SLATE, DARK, TAN, RUST = (0.45, 0.51, 0.53), (0.16, 0.17, 0.17), (0.50, 0.45, 0.36), (0.42, 0.30, 0.20)
# canopy walk on the north side [seen, Look Around 2025]: thin white roof with wood soffit on white
# square posts, a glazed one-storey room under it, a two-tier light stone plinth (dark top course)
# wrapping the west end, stairs to the doors at the east end, grassed stone terraces east of them.
# Heights from LiDAR: roof top 4.0 m, sidewalk -1.0 m relative to the plaza origin; roof ~25 x 7 m (OSM).
CX0, CX1, WALL_Y, ROOF_Y = -24.8, 0.9, 53.1, 60.3
POSTS = (-22.3, -19.2, -16.0, -12.8, -9.6, -6.5, -2.8)
POST_Y, GLASS_Y, DOOR_Y = 59.7, 58.9, 56.4
SIDE, DECK, SOFFIT, TOP = -1.0, -0.05, 3.55, 4.0
STONE, COPE, GRASS = (0.66, 0.66, 0.65), (0.34, 0.35, 0.37), (0.36, 0.46, 0.27)
WHITE, WOOD = (0.86, 0.87, 0.87), (0.55, 0.36, 0.18)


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


def stairs(B, x0, x1, y_front, n=6, run=0.3):
    """n steps from the sidewalk up to the deck, as one open-bottomed shell."""
    ys = [y_front - run * i for i in range(n)] + [DOOR_Y]
    z = SIDE - 0.5
    for i in range(n):
        h, a, b = SIDE + (DECK - SIDE) * (i + 1) / n, ys[i], ys[i + 1]
        od.face(B, [(x0, a, z), (x1, a, z), (x1, a, h), (x0, a, h)], STONE, (0, 1, 0))
        od.face(B, [(x0, a, h), (x1, a, h), (x1, b, h), (x0, b, h)], STONE, (0, 0, 1))
        od.face(B, [(x0, a, SIDE - 0.5), (x0, b, SIDE - 0.5), (x0, b, h), (x0, a, h)], STONE, (-1, 0, 0))
        z = h                                              # east side: hidden by the terraces


def tier(B, x0, x1, y1, top, grass=False, y0=WALL_Y):
    """Stone block from the tower wall to y1 with a dark top course on its north face."""
    od.box(B, x0, x1, y0, y1, SIDE - 0.5, top, STONE, top=not grass)
    if grass:
        od.face(B, [(x0, y0, top), (x1, y0, top), (x1, y1, top), (x0, y1, top)], GRASS, (0, 0, 1))
    with mt.tier(B, "hi"):
        od.face(B, [(x0, y1 + 0.01, top - 0.13), (x1, y1 + 0.01, top - 0.13), (x1, y1 + 0.01, top), (x0, y1 + 0.01, top)], COPE, (0, 1, 0))


def canopy(B):
    mid = (SIDE + DECK) / 2
    tier(B, -26.0, -2.4, 61.3, mid)
    tier(B, -25.4, -2.37, 60.65, DECK, y0=WALL_Y + 0.03)  # 3 cm proud of the lower tier's end: no z-fight
    stairs(B, -2.4, 0.9, 61.9)
    tier(B, 0.9, 6.0, 62.2, mid, grass=True)                 # terraces in front of the brick block
    tier(B, 0.93, 5.97, 61.4, 0.0, grass=True, y0=WALL_Y + 0.03)
    ring = [(-24.0, WALL_Y), (0.9, WALL_Y), (0.9, DOOR_Y), (-2.6, DOOR_Y), (-2.6, GLASS_Y), (-24.0, GLASS_Y)]
    for W in mk.walls(B, ring)[2:]:                          # tower and brick block hide the first two
        W.quad(0, None, DECK, SOFFIT, "storefront", fit=True)
    od.box(B, CX0, CX1, WALL_Y, ROOF_Y, SOFFIT, TOP, WHITE, bottom=True, under=WOOD)
    for x in POSTS:
        od.box(B, x - 0.18, x + 0.18, POST_Y - 0.18, POST_Y + 0.18, SIDE - 0.5, SOFFIT + 0.02, WHITE)   # foot buried in the stone tier: ground falls ~1 m below the deck [lidar]


def build(B):
    arches(B)
    canopy(B)


def main(render=True):
    return od.pipeline(
        CODE, HERE, ORIGIN, "node/10139147845", build, TOP,
        {"overview": ((16.0, -18.0, 8.0), (3.0, 2.0, 0.5), 35.0), "arches": ((2.8, 0.9, 2.0), (-6.0, 1.0, -0.9), 12.0), "canopy": ((-5.6, 70.0, 1.3), (-3.0, 50.0, 3.6), 17.0), "canopy_w": ((-16.0, 64.5, 1.0), (-40.0, 61.0, 0.6), 16.0)},
        {"name": "EEEL stone arches and north canopy walkway", "osm_ways": {"canopy": "way/1041852407"},
         "note": "measured from Apple Look Around (view only) and LiDAR, about 0.5 m; roof beams and door detail not modelled"},
        render=render)


if __name__ == "__main__":
    main()
