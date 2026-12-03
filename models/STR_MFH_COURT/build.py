"""STR_MFH_COURT: three small things east of the Administration - Math Sciences lawns, merged into one draw call:
- the retaining walls of the sunken half-oval court on the north side of MFH (east wall with pillars,
  railing and glass doors; south wall with windows) and a concrete block bench;
- the ground apron with steel grates between PF and EDC (OSM way near 51.07708, -114.12678), no lettering;
- the steel pipe-and-plate sculpture on the lawn east of Administration (OSM node/2762619929).
Geometry from Apple Look Around panoramas (view only, nothing stored), about 0.5-1 m. The apron's red,
orange and yellow paint is from a July 2026 survey report: which panel has which colour is inferred.

    flatpak run org.blender.Blender -b --factory-startup --python /abs/models/STR_MFH_COURT/build.py

Frame: +X east, +Y north, +Z up, metres; origin = centroid_latlon in the court; other sites are raised by
their terrain height.
"""

import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "_tools"))
import outdoor as od  # noqa: E402

CODE = os.environ.get("MK_CODE") or os.path.basename(HERE)
ORIGIN = (51.07720, -114.12818)
APRON = (51.0770764, -114.1267792)       # centre
ART = (51.0786479, -114.1275916)         # centre
BEIGE, BEIGE2, PIER = (0.55, 0.50, 0.41), (0.62, 0.56, 0.46), (0.66, 0.60, 0.50)
GLASS, FRAME, METAL, BRICK = (0.10, 0.14, 0.16), (0.78, 0.79, 0.79), (0.62, 0.64, 0.66), (0.48, 0.28, 0.21)
CONC, KERB, GRATE, STONE = (0.46, 0.46, 0.45), (0.66, 0.66, 0.64), (0.14, 0.15, 0.16), (0.56, 0.48, 0.36)
PAINT = ((0.55, 0.13, 0.09), (0.76, 0.36, 0.07), (0.83, 0.63, 0.12))
STEEL, RUSTY = (0.075, 0.068, 0.064), (0.16, 0.12, 0.10)
# court, metres from ORIGIN [seen]
EAST_X, CORNER_Y, NORTH_Y = 25.7, 9.2, 31.6
PILLARS = ((14.6, 6.1), (21.2, 5.6), (31.2, 5.6))
DOOR_Y0, DOOR_Y1 = 10.2, 14.1
SOUTH_END = (7.0, 4.2)                   # where the south wall meets MFH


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
    base = min(0.0, od.ground(ORIGIN, x0, 22)) - 0.4
    od.box(B, x0, x1, DOOR_Y1, NORTH_Y, base, 3.42, BEIGE)                          # lower wall
    od.box(B, x0, x1, CORNER_Y, DOOR_Y0, base, 3.42, PIER)
    od.box(B, x0 - 0.12, x1, CORNER_Y + 0.01, NORTH_Y - 0.01, 2.55 + 0.9, 4.8, BEIGE2, bottom=True)   # terrace beam
    od.box(B, x0 - 0.05, x1 - 0.01, DOOR_Y0 - 0.02, DOOR_Y1 + 0.02, 2.5, 3.44, BEIGE, bottom=True)    # lintel
    od.box(B, x0 + 0.3, x1 - 0.02, DOOR_Y0 - 0.02, DOOR_Y1 + 0.02, base, 2.52, GLASS)                 # recessed glazing
    for y in (10.25, 11.55, 12.45, 13.35, 14.05):                                                     # door frames
        od.box(B, x0 + 0.24, x0 + 0.32, y - 0.05, y + 0.05, -0.1, 2.5, FRAME)
    for z in (0.12, 2.2):
        od.box(B, x0 + 0.25, x0 + 0.33, 11.53, 13.38, z, z + 0.12, FRAME, bottom=True)
    for y, top in PILLARS:
        od.box(B, x0 - 0.32, x0 + 0.3, y - 0.45, y + 0.45, base, top, PIER, bottom=True)
        od.box(B, x0 - 0.38, x0 + 0.36, y - 0.51, y + 0.51, top - 0.02, top + 0.14, BEIGE2, bottom=True)
    ys = [CORNER_Y] + [p[0] for p in PILLARS]
    for a, b in zip(ys, ys[1:]):
        rail(B, (x0 + 0.15, a + 0.45), (x0 + 0.15, b - 0.45), 4.8, 4.8)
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
    rail(B, c, (c[0] + u[0] * L, c[1] + u[1] * L), 4.79, 5.5)
    od.bar(B, (2.35, 11.28, -0.4), (1.40, 11.92, -0.4), 0.5, 0.9, (0.66, 0.65, 0.62))    # block bench


def apron(B):
    ox, oy = od.offset(ORIGIN, APRON)
    ax, ay = math.sin(math.radians(60)), math.cos(math.radians(60))     # long axis bearing 60 deg [seen]

    def pt(s, t):
        return (ox + ax * s + ay * t, oy + ay * s - ax * t)             # t toward the stone wall (SSE)

    def P(s, t, h):
        return (*pt(s, t), od.ground(ORIGIN, *pt(s, t)) + h)

    # lengths along the axis from the centre [seen]: grates, and painted concrete panels between them
    grates = ((-5.6, -3.7), (0.15, 1.25), (1.55, 2.75))
    cuts = (-6.9, -5.6, -3.7, -2.55, -1.4, -0.4, 0.15, 1.25, 1.55, 2.75, 4.0, 5.4, 6.9)
    S = [-7.1] + list(cuts) + [7.1]                                          # outer strips are the kerb
    T = (-3.3, -3.1, -1.5, -0.4, 0.5, 1.4, 3.1, 3.3)
    for i, (s0, s1) in enumerate(zip(S, S[1:])):
        for j, (t0, t1) in enumerate(zip(T, T[1:])):
            if i in (0, len(S) - 2) or j in (0, len(T) - 2):
                tint = KERB
            elif (s0, s1) in grates:
                tint = GRATE
            else:                                                            # painted blocks, some panels left bare
                k = i + (j > 2 + i % 3)
                tint = CONC if k % 4 == 3 else PAINT[k % 3]
            od.face(B, [P(s0, t0, 0.09), P(s1, t0, 0.09), P(s1, t1, 0.09), P(s0, t1, 0.09)], tint, (0, 0, 1))
    rim = [(s, T[0]) for s in S] + [(S[-1], t) for t in T[1:]] + [(s, T[-1]) for s in S[-2::-1]] + [(S[0], t) for t in T[-2:0:-1]]
    for a, b in zip(rim, rim[1:] + rim[:1]):                                 # skirt down into the terrain
        m = pt((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)
        od.face(B, [P(*a, -0.3), P(*b, -0.3), P(*b, 0.09), P(*a, 0.09)], KERB, (m[0] - ox, m[1] - oy, 0))

    def block(s0, s1, t0, t1, h0, h1, tint):
        q = ((s0, t0), (s1, t0), (s1, t1), (s0, t1))
        od.hexa(B, [P(*p, h0) for p in q], [P(*p, h1) for p in q], tint)

    for s0, s1 in grates:
        for k in range(int((s1 - s0 - 0.2) / 0.22)):                         # bearing bars
            block(s0 + 0.12 + 0.22 * k, s0 + 0.17 + 0.22 * k, -2.95, 2.95, 0.05, 0.105, (0.34, 0.36, 0.38))
    for k in range(12):                                                      # low stone seat wall
        block(-7.0 + 1.15 * k, -7.0 + 1.15 * (k + 1) - 0.03, 3.2, 3.7, -0.15, 0.45 - 0.03 * (k % 2),
              tuple(v * (1 - 0.06 * (k % 3)) for v in STONE))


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
    od.face(B, top, RUSTY, (0, 0, 1))
    od.face(B, low, RUSTY, (0, 0, -1))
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
        {"court": ((-2.0, 30.0, 10.0), (22.0, 11.0, 2.0), 30.0),
         "apron": ((ax - 13, ay + 3, az + 7.0), (ax, ay, az), 35.0),
         "art": ((sx - 12, sy + 1, sz + 3.5), (sx, sy, sz + 0.3), 40.0)},
        {"name": "MFH sunken court walls, PF-EDC grate apron, steel sculpture east of Administration",
         "osm_ways": {"sculpture": "node/2762619929"},
         "note": "from Apple Look Around (view only), about 0.5-1 m; apron paint colours per a July 2026 report, "
                 "their arrangement inferred; court paving, planting and ramps not modelled"},
        render=render)


if __name__ == "__main__":
    main()
