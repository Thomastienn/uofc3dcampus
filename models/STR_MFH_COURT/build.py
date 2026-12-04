"""STR_MFH_COURT: three small things east of the Administration - Math Sciences lawns, merged into one draw call:
- the retaining walls of the sunken half-oval court on the north side of MFH (east wall with pillars,
  railing, glass doors and hedge; south wall with windows);
- the two steel vent grates in concrete kerbs between PF and EDC (near 51.07708, -114.12678), no lettering;
- the steel pipe-and-plate sculpture on the lawn east of Administration (OSM node/2762619929).
Geometry from Apple Look Around panoramas (view only, nothing stored), Esri imagery and LiDAR, about 0.5-1 m.
See refpack/REFS.md.

    flatpak run org.blender.Blender -b --factory-startup --python /abs/models/STR_MFH_COURT/build.py

Frame: +X east, +Y north, +Z up, metres; origin = centroid_latlon in the court; other sites are raised by
their terrain height.
"""

import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "_tools"))
import mktiers as mt  # noqa: E402
import outdoor as od  # noqa: E402

CODE = os.environ.get("MK_CODE") or os.path.basename(HERE)
ORIGIN = (51.07720, -114.12818)
APRON = (51.0770764, -114.1267792)       # centre
ART = (51.0786479, -114.1275916)         # centre
BEIGE, BEIGE2, PIER = (0.55, 0.50, 0.41), (0.62, 0.56, 0.46), (0.66, 0.60, 0.50)
GLASS, FRAME, METAL, BRICK = (0.10, 0.14, 0.16), (0.78, 0.79, 0.79), (0.62, 0.64, 0.66), (0.48, 0.28, 0.21)
KERB, GRATE = (0.66, 0.66, 0.64), (0.14, 0.15, 0.16)
STEEL, RUSTY, PLATE = (0.075, 0.068, 0.064), (0.16, 0.12, 0.10), (0.50, 0.48, 0.45)
# court, metres from ORIGIN: wall face and pillars from LiDAR DSM (pillar tops ~6 m over the court), rest [seen]
EAST_X, CORNER_Y = 22.6, 8.4
PILLARS = ((22.6, 13.8, 6.1), (19.8, 19.2, 5.6), (15.3, 24.9, 5.6))    # x, y, top; north of the first the wall runs NNW
DOOR_Y0, DOOR_Y1 = 9.4, 13.3
SOUTH_END = (7.0, 4.2)                   # where the south wall meets MFH
HEDGE = (0.20, 0.29, 0.12)


def rail(B, a, b, za, zb):
    """Metal railing on a wall top from a to b (x, y), base heights za, zb."""
    n = max(1, round(math.dist(a, b) / 1.8))
    for i in range(n + 1):
        t = i / n
        x, y, z = a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, za + (zb - za) * t
        od.box(B, x - 0.035, x + 0.035, y - 0.035, y + 0.035, z - 0.02, z + 1.0, METAL)
    for h in (0.45, 0.72, 0.98):
        od.bar(B, (*a, za + h), (*b, zb + h), 0.05, 0.05, METAL)


def court(B):
    x0, x1 = EAST_X, EAST_X + 0.5
    base = -0.4
    od.box(B, x0, x1, CORNER_Y, DOOR_Y0, base, 3.42, PIER)
    od.box(B, x0 - 0.12, x1, CORNER_Y + 0.01, PILLARS[0][1], 3.42, 4.8, BEIGE2, bottom=True)        # terrace beam
    od.box(B, x0 - 0.05, x1 - 0.01, DOOR_Y0 - 0.02, DOOR_Y1 + 0.02, 2.5, 3.44, BEIGE, bottom=True)    # lintel
    od.box(B, x0 + 0.3, x1 - 0.02, DOOR_Y0 - 0.02, DOOR_Y1 + 0.02, base, 2.52, GLASS)                 # recessed glazing
    with mt.tier(B, "md"):
        for y in (9.45, 10.75, 11.65, 12.55, 13.25):                                                  # door frames
            od.box(B, x0 + 0.24, x0 + 0.32, y - 0.05, y + 0.05, -0.1, 2.5, FRAME)
        for z in (0.12, 2.2):
            od.box(B, x0 + 0.25, x0 + 0.33, 10.73, 12.58, z, z + 0.12, FRAME, bottom=True)
    for a, b in zip(PILLARS, PILLARS[1:]):                                                            # NNW wall and beam
        od.bar(B, (a[0] + 0.25, a[1], base), (b[0] + 0.25, b[1], base), 0.5, 3.42 - base, BEIGE)
        od.bar(B, (a[0] + 0.19, a[1], 3.42), (b[0] + 0.19, b[1], 3.42), 0.62, 1.38, BEIGE2)
    for x, y, top in PILLARS:
        od.box(B, x - 0.32, x + 0.3, y - 0.45, y + 0.45, base - 0.03, top, PIER, bottom=True)
        od.box(B, x - 0.38, x + 0.36, y - 0.51, y + 0.51, top - 0.02, top + 0.14, BEIGE2, bottom=True)
    pts = [(x0 + 0.15, CORNER_Y)] + [(x + 0.15, y) for x, y, _ in PILLARS]
    with mt.tier(B, "md"):
        for a, b in zip(pts, pts[1:]):
            L = math.dist(a, b)
            u = ((b[0] - a[0]) / L * 0.45, (b[1] - a[1]) / L * 0.45)
            rail(B, (a[0] + u[0], a[1] + u[1]), (b[0] - u[0], b[1] - u[1]), 4.8, 4.8)
    # hedge band in front of the NNW wall, ~3 m deep and ~3 m tall [seen + lidar]
    a, b = (20.6, 14.4), (13.7, 23.9)
    L = math.dist(a, b)
    n = ((b[1] - a[1]) / L, (a[0] - b[0]) / L)
    quad = lambda w, z: [(a[0] + n[0] * w, a[1] + n[1] * w, z), (b[0] + n[0] * w, b[1] + n[1] * w, z),
                         (b[0] - n[0] * w, b[1] - n[1] * w, z), (a[0] - n[0] * w, a[1] - n[1] * w, z)]
    od.hexa(B, quad(1.5, -0.1), quad(1.0, 3.1), HEDGE)
    # south wall, running west to the MFH face: brick base, window band, two concrete beams, rising rail
    c = (EAST_X + 0.2, CORNER_Y)
    d = SOUTH_END
    L = math.dist(c, d)
    u = ((d[0] - c[0]) / L, (d[1] - c[1]) / L)
    seg = lambda s0, s1, w, z0, z1, tint, off=0.0: od.bar(
        B, (c[0] + u[0] * s0 - u[1] * off, c[1] + u[1] * s0 + u[0] * off, z0),
        (c[0] + u[0] * s1 - u[1] * off, c[1] + u[1] * s1 + u[0] * off, z0), w, z1 - z0, tint)
    seg(0, L, 0.5, -0.4, 0.82, BRICK)
    seg(0.01, L - 0.03, 0.40, 0.8, 2.62, GLASS)
    for k in range(int(L / 2.4) + 1):
        seg(k * 2.4, k * 2.4 + 0.12, 0.48, 0.81, 2.61, FRAME)
    seg(0.02, L - 0.05, 0.44, 1.68, 1.76, FRAME)
    seg(0.03, L - 0.02, 0.52, 2.6, 3.43, BEIGE)
    seg(0, L, 0.7, 3.42, 4.79, BEIGE2)
    with mt.tier(B, "md"):
        rail(B, c, (c[0] + u[0] * L, c[1] + u[1] * L), 4.79, 5.5)


def apron(B):
    ox, oy = od.offset(ORIGIN, APRON)
    ax, ay = math.sin(math.radians(60)), math.cos(math.radians(60))     # long axis bearing 60 deg [seen]

    def pt(s, t):
        return (ox + ax * s + ay * t, oy + ay * s - ax * t)             # t toward SSE

    def P(s, t, h):
        return (*pt(s, t), od.ground(ORIGIN, *pt(s, t)) + h)

    def block(s0, s1, t0, t1, h0, h1, tint):
        q = ((s0, t0), (s1, t0), (s1, t1), (s0, t1))
        od.hexa(B, [P(*p, h0) for p in q], [P(*p, h1) for p in q], tint)

    # two vent-shaft grates in concrete kerbs, set in grass and pavers [seen + sat]; lengths along the axis
    for g in (((-5.6, -3.7),), ((0.15, 1.25), (1.55, 2.75))):
        a, b = g[0][0], g[-1][1]
        for t0, t1 in ((-3.25, -3.1), (3.1, 3.25)):
            block(a - 0.15, b + 0.15, t0, t1, -0.3, 0.09, KERB)
        for s0, s1 in ((a - 0.15, a), (b, b + 0.15)) + tuple((p[1], q[0]) for p, q in zip(g, g[1:])):
            block(s0, s1, -3.1, 3.1, -0.3, 0.09, KERB)
        for s0, s1 in g:
            od.face(B, [P(s0, -3.1, 0.04), P(s1, -3.1, 0.04), P(s1, 3.1, 0.04), P(s0, 3.1, 0.04)], GRATE, (0, 0, 1))
            with mt.tier(B, "hi"):
                for k in range(int((s1 - s0 - 0.2) / 0.22)):                 # bearing bars
                    block(s0 + 0.12 + 0.22 * k, s0 + 0.17 + 0.22 * k, -2.95, 2.95, 0.04, 0.1, (0.34, 0.36, 0.38))


def sculpture(B):
    ox, oy = od.offset(ORIGIN, ART)
    gz = od.ground(ORIGIN, ox, oy)
    ax, ay = math.sin(math.radians(20)), math.cos(math.radians(20))     # long axis: s toward NNE [seen]
    pt = lambda s, v, z: (ox + ax * s + ay * v, oy + ay * s - ax * v, z + od.ground(ORIGIN, ox + ax * s, oy + ay * s))

    def pipe(s0, s1, v, z, r=0.21, n=14, m=8):
        """Round steel tube along s, centre height z(s)."""
        S = [s0 + (s1 - s0) * i / n for i in range(n + 1)]
        ring = lambda s: [pt(s, v + r * math.cos(2 * math.pi * k / m), z(s) + r * math.sin(2 * math.pi * k / m)) for k in range(m)]
        rings = [ring(s) for s in S]
        for i in range(n):
            for k in range(m):
                a = 2 * math.pi * (k + 0.5) / m
                od.face(B, [rings[i][k], rings[i + 1][k], rings[i + 1][(k + 1) % m], rings[i][(k + 1) % m]], STEEL,
                        (ay * math.cos(a), -ax * math.cos(a), math.sin(a)))
        od.face(B, rings[0], STEEL, (-ax, -ay, 0))
        od.face(B, rings[n], STEEL, (ax, ay, 0))

    curve = lambda s: 0.17 + 0.36 * ((s + 0.4) / 3.8) ** 2
    pipe(-4.2, 3.0, 0.45, curve)                       # the long curved tube
    pipe(-4.0, 0.2, -0.3, lambda s: 0.17 + 0.22 * (s / 4.0) ** 2)
    plate = [(0.35, -1.0, 0.2), (4.2, -1.0, 0.46), (4.2, -0.15, 0.46), (0.35, -0.15, 0.2)]
    top = [pt(*p) for p in plate]
    low = [pt(s, v, z - 0.07) for s, v, z in plate]
    od.face(B, top, PLATE, (0, 0, 1))
    od.face(B, low, PLATE, (0, 0, -1))
    c = [sum(p[i] for p in top) / 4 for i in range(3)]
    for i in range(4):
        j = (i + 1) % 4
        od.face(B, [low[i], low[j], top[j], top[i]], RUSTY, ((top[i][0] + top[j][0]) / 2 - c[0], (top[i][1] + top[j][1]) / 2 - c[1], 0))
    ring = [pt(s, v, 0)[:2] for s, v in ((0.15, -1.03), (0.45, -1.03), (0.45, 0.05), (0.15, 0.05))]
    od.prism(B, ring, gz - 0.2, gz + 0.55, RUSTY)      # square block where plate and tube meet


def build(B):
    court(B)
    apron(B)
    sculpture(B)


def main(render=True):
    ax, ay = od.offset(ORIGIN, APRON)
    sx, sy = od.offset(ORIGIN, ART)
    az, sz = od.ground(ORIGIN, ax, ay), od.ground(ORIGIN, sx, sy)
    return od.pipeline(
        CODE, HERE, ORIGIN, "node/2762619929", build, 7.0,
        {"overview": ((-2.0, 30.0, 10.0), (20.0, 13.0, 2.0), 30.0),
         "court_E": ((9.1, 18.9, 2.2), (25.7, 14.0, 2.5), 14.0),       # Look Around 51.07737,-114.12805
         "apron_W": ((ax, ay, az + 1.9), (ax - 12.8, ay, az - 0.1), 16.0),   # Look Around 51.07708,-114.12678
         "art_E": ((sx - 12.0, sy - 1.0, sz + 2.0), (sx, sy, sz + 0.1), 18.0)},   # Look Around near 51.07865,-114.12759
        {"name": "MFH sunken court walls, PF-EDC vent grates, steel sculpture east of Administration",
         "osm_ways": {"sculpture": "node/2762619929"},
         "note": "Apple Look Around (view only), Esri imagery and LiDAR, about 0.5-1 m; court stairs, paving "
                 "and planting other than the hedge not modelled"},
        render=render)


if __name__ == "__main__":
    main()
