"""STR_MFH_CIRCLE: the round planter plaza between Murray Fraser Hall, the Administration Building and
Professional Faculties (OSM node/2762720947 marks the plain white stone in it; no inscription is modelled):
- the round central planter with its low concrete rim, shrubs and the white stone;
- the tall curved planter on the west with ornamental grasses and two timber-topped bench ledges facing the centre;
- the low curved shrub planter on the south-east and the thin seat-high wall on the east.
Geometry from Apple Look Around panoramas (view only, nothing stored) and Esri imagery, about 0.3-0.5 m.
See refpack/REFS.md.

    flatpak run org.blender.Blender -b --factory-startup --python /abs/models/STR_MFH_CIRCLE/build.py

Frame: +X east, +Y north, +Z up, metres; origin = centroid_latlon at the centre of the round planter; z = 0 is
the ground under MFH's terrace, the plaza itself is at z = TERRACE.
"""

import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "_tools"))
import mktiers as mt  # noqa: E402
import outdoor as od  # noqa: E402
from blobkit import hull  # noqa: E402

CODE = os.environ.get("MK_CODE") or os.path.basename(HERE)
ORIGIN = (51.0771518, -114.127861)
TERRACE = 3.73      # the circle lies on MFH's upper terrace, this far over the ground at the origin (top face of MFH.glb there) [seen: railings over the lower court]
# colours sampled from the Look Around photos (sRGB), lit/shade averaged
WALL, RIM, SOIL = (0.72, 0.63, 0.58), (0.66, 0.62, 0.57), (0.36, 0.31, 0.26)
TIMBER, GRASS, SHRUB, STONE = (0.80, 0.73, 0.63), (0.76, 0.64, 0.42), (0.42, 0.52, 0.26), (0.86, 0.86, 0.85)
LEAF = (0.47, 0.54, 0.30)       # green of the ornamental grass under its buff plumes [seen]


def sector(B, r0, r1, a0, a1, z0, z1, tint, step=8.0, sides="tioe"):
    """Annular sector r0..r1 between angles a0..a1 (degrees from +X, counter-clockwise), in ~step-degree pieces;
    `sides` picks the faces: t top, i inner, o outer, e ends (no shared faces between pieces)."""
    n = max(1, math.ceil(abs(a1 - a0) / step))
    at = lambda r, a, z: (r * math.cos(a), r * math.sin(a), z)
    angs = [math.radians(a0 + (a1 - a0) * k / n) for k in range(n + 1)]
    for a, b in zip(angs, angs[1:]):
        m = (a + b) / 2
        if "t" in sides:
            od.face(B, [at(r0, a, z1), at(r1, a, z1), at(r1, b, z1), at(r0, b, z1)], tint, (0, 0, 1))
        if "o" in sides:
            od.face(B, [at(r1, a, z0), at(r1, b, z0), at(r1, b, z1), at(r1, a, z1)], tint, (math.cos(m), math.sin(m), 0))
        if "i" in sides and r0 > 0:
            od.face(B, [at(r0, a, z0), at(r0, b, z0), at(r0, b, z1), at(r0, a, z1)], tint, (-math.cos(m), -math.sin(m), 0))
    if "e" in sides:
        for a, sgn in ((angs[0], -1), (angs[-1], 1)):
            od.face(B, [at(r0, a, z0), at(r1, a, z0), at(r1, a, z1), at(r0, a, z1)], tint,
                    (-math.sin(a) * sgn * (1 if a1 > a0 else -1), math.cos(a) * sgn * (1 if a1 > a0 else -1), 0))


def planter(B, r0, r1, a0, a1, h, rim, plant, ph, every):
    """Curved planter: rim walls on both edges, closed ends, soil 0.1 under the rim, tufts of `plant` (md tier)."""
    tint = RIM if h < 0.6 else WALL
    sector(B, r0, r0 + rim, a0, a1, 0, h, tint, sides="tio")
    sector(B, r1 - rim, r1, a0, a1, 0, h, tint, sides="tio")
    sector(B, r0, r1, a0, a1, 0, h, tint, sides="e")
    sector(B, r0 + rim, r1 - rim, a0, a1, 0, h - 0.1, SOIL, sides="t")
    with mt.tier(B, "md"):
        rows = 2 if r1 - r0 > 2 else 1
        w = min(0.3, (r1 - r0) / (2 * rows) - rim)
        for j in range(rows):
            r = r0 + (r1 - r0) * (j + 0.5) / rows
            n = max(1, round(math.radians(abs(a1 - a0)) * r / every))
            for i in range(n):
                a = math.radians(a0 + (a1 - a0) * (i + 0.5 * (1 + j % 2) / 1.5) / n)
                tuft(B, r * math.cos(a), r * math.sin(a), h - 0.1, w, ph * (0.85 + 0.3 * ((i * 7 + j) % 3) / 2), plant)


def tuft(B, x, y, z, w, h, tint):
    """Clump of plants. Grass: green blades arching out all round, buff plumes standing above them; shrub or daylily:
    a low round mound. Near: thin blades; far (md): a plain cone or mound."""
    turn = (x * 7.3 + y * 4.1) % 1.0
    grass = tint == GRASS
    leaf = LEAF if grass else tint
    if not grass:                                                # spreading: the clumps close up over the soil [seen]
        w, h = 1.65 * w, 0.75 * h
    with mt.tier(B, "md"):
        n = 5 if grass else 7
        ring = [(x + math.cos(2 * math.pi * (k + turn) / n) * w * r, y + math.sin(2 * math.pi * (k + turn) / n) * w * r, z + zz)
                for r, zz in (((0.85, 0.40 * h), (0.6, 0.0)) if grass else ((0.8, 0.62 * h), (1.2, 0.0))) for k in range(n)]
        top = (x, y, z + (0.80 if grass else 0.75) * h)
        shade = tuple(0.82 * c for c in leaf)
        for k in range(n):
            j = (k + 1) % n
            c = math.cos(2 * math.pi * (k + 0.5 + turn) / n), math.sin(2 * math.pi * (k + 0.5 + turn) / n)
            od.face(B, [ring[k], ring[j], top], leaf, (*c, 1.0))
            od.face(B, [ring[n + k], ring[n + j], ring[j], ring[k]], shade, (*c, -0.2))
    with mt.tier(B, "hi"):
        n = 8 if grass else 10
        for k in range(n):                                       # arching blades, two-sided
            a = 2 * math.pi * (k + turn) / n + 0.5 * math.sin(k * 2.4)
            c, s = math.cos(a), math.sin(a)
            r = w * (1.25 + 0.3 * math.sin(k * 1.7))
            t = 0.03
            p0, p1, p2 = (x + c * w * 0.3, y + s * w * 0.3, z + 0.2 * h), (x + c * r * 0.75, y + s * r * 0.75, z + h * (0.95 if grass else 1.1)), (x + c * r * 1.2, y + s * r * 1.2, z + h * (0.70 if grass else 0.8))
            side = lambda p, m: (p[0] - s * m, p[1] + c * m, p[2])
            for out in (1, -1):
                od.face(B, [side(p0, t), side(p0, -t), side(p1, -t), side(p1, t)], leaf, (-c * out, -s * out, 0.6 * out))
                od.face(B, [side(p1, t), side(p1, -t), p2], leaf, (c * out, s * out, 1.2 * out))
    if grass:
        for k in range(6):                                       # feathery plumes; every other one goes with distance
            with mt.tier(B, "hi" if k % 2 else "md"):
                a = 2 * math.pi * (k + turn) / 6
                c, s = math.cos(a), math.sin(a)
                r, zz = w * (0.45 + 0.3 * (k % 2)), z + h * (1.35 + 0.18 * math.sin(k * 2.1 + turn * 6))
                b0, tip = (x + c * r * 0.6, y + s * r * 0.6, zz - 0.85 * h), (x + c * r * 1.3, y + s * r * 1.3, zz)
                m = [0.4 * b0[i] + 0.6 * tip[i] for i in range(3)]
                for q in range(3):
                    e0, e1 = ((m[0] + 0.075 * math.cos(2 * math.pi * (q + d) / 3), m[1] + 0.075 * math.sin(2 * math.pi * (q + d) / 3), m[2]) for d in (0, 1))
                    f = (math.cos(2 * math.pi * (q + 0.5) / 3), math.sin(2 * math.pi * (q + 0.5) / 3), 0)
                    od.face(B, [e0, e1, tip], tint, f)
                    od.face(B, [e0, e1, b0], tint, f)


def bench(B, r0, r1, a0, a1):
    """Concrete ledge 0.42 high with a timber top, along the inside of the tall planter."""
    sector(B, r0, r1, a0, a1, 0, 0.42, WALL, sides="ie")       # its back is the planter wall
    sector(B, r0 - 0.03, r1, a0, a1, 0.42, 0.47, TIMBER, sides="tie")


def build(B):
    # tall west planter: wall face at r 5.5, back at r 7.9, ~1.0 m high, 137-235 deg [sat + seen mem_2, mem2_1]
    planter(B, 5.5, 7.9, 137, 235, 1.0, 0.25, GRASS, 0.8, 1.0)
    bench(B, 5.0, 5.5, 141, 183)
    bench(B, 5.0, 5.5, 187, 231)
    # round central planter, r 3.3, low rim [sat + seen], white stone inside it at (0.5, -2.25) [sat + seen]
    sector(B, 3.0, 3.3, 0, 360, 0, 0.45, RIM, 10, "tio")
    for k in range(36):                          # soil disc as a fan
        od.face(B, [(0, 0, 0.35)] + [(3.0 * math.cos(j * math.pi / 18), 3.0 * math.sin(j * math.pi / 18), 0.35) for j in (k, k + 1)],
                SOIL, (0, 0, 1))
    with mt.tier(B, "md"):
        for x, y in ((-1.4, 1.2), (0.4, 1.8), (1.6, 0.6), (-1.6, -0.6), (0.0, 0.0), (1.4, -1.2), (-0.6, -1.7)):
            tuft(B, x, y, 0.35, 0.45, 0.6, SHRUB)
        tuft(B, -0.4, 0.9, 0.35, 0.3, 1.1, GRASS)
    stone = [(-0.12, -2.50, 0.3), (0.30, -2.62, 0.3), (0.95, -2.55, 0.3), (1.18, -2.20, 0.3), (0.85, -1.92, 0.3), (0.10, -1.98, 0.3),      # a
             (0.02, -2.38, 0.58), (0.38, -2.50, 0.74), (0.72, -2.40, 0.86), (1.00, -2.24, 0.70), (0.66, -2.06, 0.80), (0.22, -2.12, 0.66)]   # rough boulder
    hull(B, stone, "neutral", STONE)
    # low south-east shrub planter, r 5.8-7.6, -90..-22 deg [sat + seen mem2_1]
    planter(B, 5.8, 7.6, -90, -22, 0.45, 0.2, SHRUB, 0.55, 1.2)
    # thin seat-high wall on the east, r 7.2-7.6, -22..35 deg [sat + seen mem2_1]
    sector(B, 7.2, 7.6, -22, 35, 0, 0.45, RIM)
    for v in B.bm.verts:                         # up onto the terrace; feet 5 cm into its slab
        v.co.z = TERRACE + (v.co.z if v.co.z > 0.001 else -0.05)


def main(render=True):
    return od.pipeline(
        CODE, HERE, ORIGIN, "node/2762720947", build, TERRACE + 1.9,
        {"overview": ((-14.0, -16.0, 10.0 + TERRACE), (0.0, 0.0, TERRACE), 30.0),
         "circle_N": ((-4.0, -9.4, 1.7 + TERRACE), (-0.5, 6.0, 0.3 + TERRACE), 13.0),      # Look Around 51.07706,-114.12793 heading N
         "bench_S": ((-1.0, 4.6, 1.7 + TERRACE), (-5.0, -7.0, 0.3 + TERRACE), 13.0)},      # Look Around 51.07722,-114.1279 heading S
        {"name": "Circle plaza between MFH, Administration and PF: planters, bench ledges, white stone",
         "osm_ways": {"stone": "node/2762720947"},
         "note": "Apple Look Around (view only) and Esri imagery, about 0.3-0.5 m; paving rings, bollard lights "
                 "and the stone's surface detail not modelled"},
        render=render, ground=None)


if __name__ == "__main__":
    main()
