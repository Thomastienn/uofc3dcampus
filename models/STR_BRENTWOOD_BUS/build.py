"""STR_BRENTWOOD_BUS: the bus loop at Brentwood station (OSM way/4651974) as it stands in 2026:
- the sawtooth island and the long kerb-side platform, raised 0.15 m with kerbs;
- three glass shelters on the island (two with arched roofs), the long blue-framed one on the kerb side;
- twin and single lamps, domed concrete bollards, benches, bins, boxes, map boards, the lit pillar, the Crowchild fence.
Plan positions off the City aerial of Sep 2026, heights off its shadows (sun 41 deg up), looks off photos of 2025-2026:
refpack/REFS.md. The asphalt is a map fill (viewer/src/map/ground/outdoor.ts BUS_LOOP), the stop posts are props placed there
(POSTS), the bridge, stairs and lift tower are in models/STN_BRENTWOOD.

    flatpak run org.blender.Blender -b --factory-startup --python /abs/models/STR_BRENTWOOD_BUS/build.py

Frame: +X east, +Y north, +Z up, metres; origin = centroid_latlon. Everything is drawn over a flat street at z = 0, then settle()
lowers each vertex onto the drawn road under it: rebuild if data/terrain.json changes.
"""

import json
import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "_tools"))
import bpy  # noqa: E402
import mktiers as mt  # noqa: E402
import modelkit as mk  # noqa: E402
import outdoor as od  # noqa: E402
from mathutils import Vector  # noqa: E402
from mathutils.geometry import delaunay_2d_cdt  # noqa: E402

CODE = os.environ.get("MK_CODE") or os.path.basename(HERE)
X0, Z0 = -175.0, -965.0                                  # origin in world metres (x east, z south)
ORIGIN = (51.0866784, -114.132505)
ROAD = -0.09                                             # the drawn road under the terrain height (osmGround.ts MAP_KINDS.road)
STEP = 0.15                                              # kerb height
mt.LIMITS = {"md": 3000, "lo": 800}

SLAB, TAN, KERB = (0.74, 0.72, 0.67), (0.77, 0.69, 0.61), (0.62, 0.60, 0.56)
STEEL, RIB, ROOF = (0.66, 0.69, 0.70), (0.86, 0.90, 0.90), (0.55, 0.70, 0.65)
BLUE, PALE, ALU = (0.24, 0.49, 0.54), (0.80, 0.83, 0.83), (0.74, 0.76, 0.76)
BLACK, POLE, STONE = (0.10, 0.11, 0.12), (0.30, 0.28, 0.26), (0.73, 0.69, 0.61)
SEAT, BOX, RED, NAVY, WHITE = (0.17, 0.19, 0.20), (0.05, 0.22, 0.60), (0.68, 0.10, 0.10), (0.10, 0.15, 0.28), (0.92, 0.92, 0.90)
GALV = (0.60, 0.62, 0.62)

# OSM way/275853548 and way/275854079, world x, z
ISLAND = [(-217.8, -1009.3), (-215.9, -1009.1), (-214.1, -1008.3), (-208.5, -1003.0), (-200.5, -995.0), (-196.5, -995.2), (-187.9, -986.1),
          (-185.7, -984.7), (-183.2, -983.1), (-180.2, -983.6), (-172.3, -974.9), (-169.8, -973.0), (-168.1, -971.9), (-164.4, -972.1),
          (-156.0, -963.2), (-151.9, -960.2), (-148.3, -960.7), (-138.7, -950.6), (-127.6, -942.4), (-126.8, -940.6), (-126.8, -938.7),
          (-127.9, -936.3), (-131.1, -934.5), (-134.3, -934.6), (-136.9, -935.7), (-139.5, -937.7), (-145.4, -944.3), (-151.4, -951.0),
          (-154.0, -953.1), (-155.7, -954.2), (-157.4, -954.0), (-159.9, -954.4), (-168.0, -963.2), (-171.7, -965.5), (-175.6, -965.3),
          (-184.5, -975.1), (-188.1, -977.3), (-191.9, -977.3), (-200.0, -986.1), (-203.2, -988.2), (-207.5, -988.2), (-215.9, -997.5),
          (-219.4, -1000.0), (-221.4, -1002.2), (-222.2, -1004.0), (-222.2, -1005.3), (-221.6, -1006.9), (-219.9, -1008.7)]
KERBSIDE = [(-235.2, -990.1), (-234.3, -996.3), (-233.3, -995.9), (-232.1, -995.5), (-230.4, -992.8), (-227.4, -989.2), (-223.8, -985.7),
            (-161.9, -940.9), (-146.3, -929.5), (-141.0, -925.7), (-137.6, -923.6), (-134.1, -922.2), (-130.4, -921.5), (-127.6, -921.5),
            (-125.4, -921.6), (-122.9, -922.3), (-109.3, -925.7), (-106.5, -926.0), (-103.5, -925.9), (-100.1, -924.7), (-97.3, -923.0),
            (-98.3, -921.7), (-99.2, -920.6), (-102.3, -917.0), (-103.0, -916.8), (-103.7, -917.0), (-105.4, -918.4), (-107.0, -918.0),
            (-108.8, -923.2), (-124.5, -919.0), (-123.4, -914.6), (-124.2, -914.0), (-127.4, -913.2), (-129.0, -913.0), (-130.5, -913.1),
            (-132.6, -914.2), (-139.2, -918.5), (-149.0, -924.7), (-155.4, -929.1), (-166.2, -936.6), (-209.4, -968.7), (-231.3, -986.5)]


def at(x, z):
    """World x, z -> model x, y."""
    return x - X0, Z0 - z


class Frame:
    """Local frame at world (x, z): a along world direction (dx, dz), b to its left seen from above, z over the street."""

    def __init__(self, x, z, dx, dz, up=0.0):
        n = math.hypot(dx, dz)
        self.o, self.a, self.up = at(x, z), (dx / n, -dz / n), up

    def p(self, a, b, z=None):
        x, y = self.o[0] + a * self.a[0] - b * self.a[1], self.o[1] + a * self.a[1] + b * self.a[0]
        return (x, y) if z is None else (x, y, z + self.up)

    def box(self, B, a0, a1, b0, b1, z0, z1, tint, **kw):
        od.prism(B, [self.p(a0, b0), self.p(a1, b0), self.p(a1, b1), self.p(a0, b1)], z0 + self.up, z1 + self.up, tint, **kw)

    def quad(self, B, pts, tint, out):
        """Flat face of local (a, b, z) points looking to local direction out."""
        d = (out[0] * self.a[0] - out[1] * self.a[1], out[0] * self.a[1] + out[1] * self.a[0], out[2])
        od.face(B, [self.p(*q) for q in pts], tint, d)


def disc(B, x, y, r0, z0, r1, z1, n, tint, tip=None):
    """n-sided cone frustum about (x, y), smooth-shaded; tip = height of the point that closes it."""
    ring = lambda r, z: [(x + r * math.cos(2 * math.pi * i / n), y + r * math.sin(2 * math.pi * i / n), z) for i in range(n)]
    lo, hi = ring(r0, z0), ring(r1, z1)
    for i in range(n):
        j, m = (i + 1) % n, 2 * math.pi * (i + 0.5) / n
        for q, up in [([lo[i], lo[j], hi[j], hi[i]], max(0.0, r0 - r1))] + ([([hi[i], hi[j], (x, y, tip)], 1.0)] if tip else []):
            B.face(q, B.uv_flat("neutral", q) or [(0.5, sum(B.strip("neutral")) / 2)] * len(q), tint,
                   (math.cos(m), math.sin(m), 0.01 + up)).smooth = True


# ------------------------------------------------------------------ platforms ----
def slab(B, ring, tint):
    """Raised platform: paved top over a grid fine enough for the ground's slope (coarse in lo), kerb face and kerb stone."""
    pts = mk.ring([at(*p) for p in ring] + [at(*ring[0])])
    n = len(pts)
    inside = lambda x, y: sum((a[1] > y) != (b[1] > y) and x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]
                              for a, b in zip(pts, pts[1:] + pts[:1])) % 2
    far = lambda x, y: min(math.hypot(x - a, y - b) for a, b in pts) > 2.5
    for tag, g in (("lo_only", 0), ("md", 6.0)):
        xs, ys = [p[0] for p in pts], [p[1] for p in pts]
        grid = [(min(xs) + i * g, min(ys) + j * g) for i in range(int((max(xs) - min(xs)) / g) + 1)
                for j in range(int((max(ys) - min(ys)) / g) + 1)] if g else []
        flat = [Vector(p) for p in pts + [p for p in grid if inside(*p) and far(*p)]]
        vs, _, fs, *_ = delaunay_2d_cdt(flat, [(i, (i + 1) % n) for i in range(n)], [], 1, 1e-4)
        with mt.tier(B, tag):
            for f in fs:
                od.face(B, [(vs[i][0], vs[i][1], STEP) for i in f], tint, (0, 0, 1))
    for a, b in zip(pts, pts[1:] + pts[:1]):
        l = math.hypot(b[0] - a[0], b[1] - a[1])
        out = ((b[1] - a[1]) / l, -(b[0] - a[0]) / l)
        with mt.tier(B, "lo"):
            od.face(B, [(*a, -0.5), (*b, -0.5), (*b, STEP), (*a, STEP)], KERB, (*out, 0))
        with mt.tier(B, "hi"):
            k = 0.16
            od.face(B, [(*a, STEP + 0.006), (*b, STEP + 0.006), (b[0] - k * out[0], b[1] - k * out[1], STEP + 0.006),
                        (a[0] - k * out[0], a[1] - k * out[1], STEP + 0.006)], KERB, (0, 0, 1))


# ------------------------------------------------------------------- shelters ----
def arched(B, f, L, W, bays, ribs):
    """Glass shelter L x W: steel frame with a mid rail, green-tinted arched roof (eaves 2.45, crown 3.05) under pale ribs, benches
    down both sides. The clear panes are left out: opaque ones would hide the inside the photos show."""
    a0, b0, eave, crown = L / 2, W / 2, 2.45, 0.6
    arc = lambda n, dz=0.0: [(b0 * 1.06 * -math.cos(math.pi * k / n), eave + dz + crown * math.sin(math.pi * k / n) ** 0.8) for k in range(n + 1)]
    for tag, n in (("lo_only", 2), ("md", 6)):
        with mt.tier(B, tag):
            for (b1, z1), (b2, z2) in zip(arc(n), arc(n)[1:]):
                for s in (1, -1):                                   # seen from above and from inside
                    f.quad(B, [(-a0 - 0.1, b1, z1), (a0 + 0.1, b1, z1), (a0 + 0.1, b2, z2), (-a0 - 0.1, b2, z2)], ROOF,
                           (0, s * (z1 - z2), s * (b2 - b1)))
    with mt.tier(B, "hi"):
        for i in range(ribs + 1):
            a = -a0 + L * i / ribs
            for (b1, z1), (b2, z2) in zip(arc(4, 0.03), arc(4, 0.03)[1:]):
                f.quad(B, [(a - 0.05, b1, z1), (a + 0.05, b1, z1), (a + 0.05, b2, z2), (a - 0.05, b2, z2)], RIB, (0, z1 - z2, b2 - b1))
    for i in range(bays + 1):
        a = -a0 + L * i / bays
        for b in (-b0, b0):
            with mt.tier(B, "lo" if i in (0, bays) else "md"):
                f.box(B, a - 0.04, a + 0.04, b - 0.04, b + 0.04, STEP, eave, STEEL, top=False)
    for b in (-b0, b0):
        with mt.tier(B, "md"):
            f.box(B, -a0 - 0.1, a0 + 0.1, b - 0.05, b + 0.05, eave - 0.1, eave, STEEL, bottom=True)
        with mt.tier(B, "hi"):
            f.box(B, -a0, a0, b - 0.03, b + 0.03, STEP + 0.05, STEP + 0.12, STEEL)
            f.box(B, -a0, a0, b - 0.02, b + 0.02, 1.15, 1.19, RIB, bottom=True)
    for a in (-a0, a0):                                             # end frames: rails to the doorway, arch over it
        with mt.tier(B, "md"):
            f.box(B, a - 0.04, a + 0.04, -b0, b0, eave - 0.1, eave, STEEL, bottom=True)
        with mt.tier(B, "hi"):
            for b in (-0.55, 0.55):
                f.box(B, a - 0.03, a + 0.03, b - 0.03, b + 0.03, STEP, eave - 0.1, STEEL, top=False)
                s = b0 if b > 0 else -b0
                f.box(B, a - 0.02, a + 0.02, min(b, s), max(b, s), 1.15, 1.19, RIB, bottom=True)
    for b in (-b0 + 0.35, b0 - 0.35):
        for i in range(2):
            m, h = (i - 0.5) * L * 0.46, L * 0.19
            seat(B, f, m - h, m + h, b, 1 if b > 0 else -1)


def seat(B, f, a0, a1, b, back):
    """Bench: seat and a low back on two legs; back = side of the back rest (0: none)."""
    with mt.tier(B, "md"):
        f.box(B, a0, a1, b - 0.2, b + 0.2, STEP + 0.40, STEP + 0.46, SEAT, bottom=True)
    with mt.tier(B, "hi"):
        if back:
            f.box(B, a0, a1, b + back * 0.2 - 0.02, b + back * 0.2 + 0.02, STEP + 0.55, STEP + 0.85, SEAT, bottom=True)
        for a in (a0 + 0.2, a1 - 0.2):
            f.box(B, a - 0.04, a + 0.04, b - 0.15, b + 0.15, STEP, STEP + 0.40, SEAT, top=False)


def flat_shelter(B, f, L=5.8, W=1.7):
    """The older glass shelter at the island's NW end: nearly flat glass roof on slim posts, open to the kerb side (b < 0)."""
    a0, b0 = L / 2, W / 2
    with mt.tier(B, "lo"):
        f.box(B, -a0 - 0.15, a0 + 0.15, -b0 - 0.1, b0 + 0.1, 2.48, 2.54, ROOF, bottom=True)
    with mt.tier(B, "hi"):
        for i in range(7):
            a = -a0 + L * i / 6
            f.quad(B, [(a - 0.03, -b0 - 0.1, 2.545), (a + 0.03, -b0 - 0.1, 2.545), (a + 0.03, b0 + 0.1, 2.545), (a - 0.03, b0 + 0.1, 2.545)],
                   RIB, (0, 0, 1))
        for b in (-b0 - 0.1, b0 + 0.1):
            s = 1 if b > 0 else -1
            f.quad(B, [(-a0 - 0.15, b + s * 0.005, 2.44), (a0 + 0.15, b + s * 0.005, 2.44), (a0 + 0.15, b + s * 0.005, 2.55),
                       (-a0 - 0.15, b + s * 0.005, 2.55)], STEEL, (0, s, 0))
    for a in (-a0, 0.0, a0):
        for b in (-b0, b0):
            with mt.tier(B, "lo" if a else "md"):
                f.box(B, a - 0.035, a + 0.035, b - 0.035, b + 0.035, STEP, 2.48, STEEL, top=False)
    with mt.tier(B, "hi"):
        for z in (STEP + 0.06, 1.15, 2.36):
            f.box(B, -a0, a0, b0 - 0.02, b0 + 0.02, z, z + 0.05, STEEL, bottom=True)
            for a in (-a0, a0):
                f.box(B, a - 0.02, a + 0.02, -b0, b0, z, z + 0.05, STEEL, bottom=True)
        f.box(B, -0.02, 0.02, -b0, b0, 1.15, 1.2, STEEL, bottom=True)       # the glass partition mid-way
    for a in (-1.35, 1.35):
        seat(B, f, a - 0.95, a + 0.95, 0.45, 0)


def blue_shelter(B, f, L=8.5, W=2.1):
    """Long kerb-side shelter: blue steel posts and a deep blue eave, aluminium window frames, pale roof with a rim, benches inside."""
    a0, b0, z1, z2 = L / 2, W / 2, 2.35, 2.62
    with mt.tier(B, "lo"):
        f.box(B, -a0, a0, -b0, b0, z1, z2, BLUE, bottom=True)
    with mt.tier(B, "md"):
        f.quad(B, [(-a0 + 0.12, -b0 + 0.12, z2 + 0.005), (a0 - 0.12, -b0 + 0.12, z2 + 0.005), (a0 - 0.12, b0 - 0.12, z2 + 0.005),
                   (-a0 + 0.12, b0 - 0.12, z2 + 0.005)], PALE, (0, 0, 1))
    for i in range(4):
        a = -a0 + 0.08 + (L - 0.16) * i / 3
        for b in (-b0 + 0.07, b0 - 0.07):
            with mt.tier(B, "lo" if i in (0, 3) else "md"):
                f.box(B, a - 0.07, a + 0.07, b - 0.06, b + 0.06, STEP, z1, BLUE, top=False)
            with mt.tier(B, "hi"):
                f.box(B, a - 0.05, a + 0.05, b - 0.05, b + 0.05, z2, z2 + 0.08, BLUE)
    bays = [-a0 + 0.08 + (L - 0.16) * k / 6 for k in range(7)]
    with mt.tier(B, "hi"):
        for s in (-1, 1):
            b = s * (b0 - 0.07)
            for k in range(6):
                if (k in (1, 4)) if s < 0 else (k == 2):                 # doorways
                    continue
                p, q = bays[k] + 0.08, bays[k + 1] - 0.08
                for z in (STEP + 0.12, 1.1, z1 - 0.06):
                    f.box(B, p, q, b - 0.025, b + 0.025, z, z + 0.05, ALU, bottom=True)
                for a in (p, q):
                    f.box(B, a - 0.025, a + 0.025, b - 0.024, b + 0.024, STEP + 0.12, z1, ALU, top=False)
        for a in (-a0 + 0.08, a0 - 0.08):
            for z in (STEP + 0.12, z1 - 0.06):
                f.box(B, a - 0.025, a + 0.025, -b0 + 0.13, b0 - 0.13, z, z + 0.05, ALU, bottom=True)
            f.box(B, a - 0.024, a + 0.024, -0.025, 0.025, STEP + 0.12, z1, ALU, top=False)
    for a in (-2.9, 0.0, 2.9):
        seat(B, f, a - 0.9, a + 0.9, 0.55, 1)


# ------------------------------------------------------------------ furniture ----
def lamp(B, x, z, twin, along=(1.1, 0.6)):
    """Street light: black twin-headed 8.2 m on the island, brown single-headed 9.5 m on the kerb side."""
    f, h, tint = Frame(x, z, *along, up=STEP), 8.2 if twin else 9.5, BLACK if twin else POLE
    with mt.tier(B, "lo"):
        f.box(B, -0.07, 0.07, -0.07, 0.07, 0, h, tint)
    for s in (-1, 1) if twin else (1,):
        with mt.tier(B, "md"):
            f.box(B, min(s * 0.07, s * 0.45), max(s * 0.07, s * 0.45), -0.04, 0.04, h - 0.14, h - 0.06, tint, bottom=True)
            f.box(B, min(s * 0.4, s * 1.05), max(s * 0.4, s * 1.05), -0.19, 0.19, h - 0.16, h - 0.02, tint, bottom=True, under=WHITE)
    with mt.tier(B, "hi"):
        disc(B, *f.o, 0.24, STEP, 0.2, STEP + 0.12, 8, STONE if twin else tint, tip=STEP + 0.12)


def bollard(B, x, z):
    """Domed concrete bollard, 0.36 m across, 1.05 m tall, a groove under the dome."""
    x, y = at(x, z)
    with mt.tier(B, "md"):
        disc(B, x, y, 0.18, STEP, 0.18, STEP + 0.80, 7, STONE)
        disc(B, x, y, 0.18, STEP + 0.84, 0.13, STEP + 0.98, 7, STONE, tip=STEP + 1.05)
    with mt.tier(B, "hi"):
        disc(B, x, y, 0.155, STEP + 0.80, 0.155, STEP + 0.84, 7, KERB)


def concrete_bench(B, x, z, dx, dz):
    """Concrete bench with a back panel, 1.9 m."""
    f = Frame(x, z, dx, dz, up=STEP)
    with mt.tier(B, "md"):
        f.box(B, -0.95, 0.95, -0.45, 0.1, 0.36, 0.46, STONE, bottom=True)
        f.box(B, -0.95, 0.95, 0.1, 0.2, 0.2, 1.05, STONE, bottom=True)
        for a in (-0.75, 0.75):
            f.box(B, a - 0.1, a + 0.1, -0.4, 0.1, 0, 0.36, STONE, top=False)


def post_box(B, x, z, dx, dz, tint, h=1.35, w=0.7):
    """Blue recycling box or red/blue news box: body, sloping hood, slot and a white label."""
    f, k = Frame(x, z, dx, dz, up=STEP), w / 2
    with mt.tier(B, "md"):
        f.box(B, -k, k, -0.3, 0.3, 0.04, h, tint)
    with mt.tier(B, "hi"):
        for s in (-1, 1):
            f.quad(B, [(-k * 0.7, s * 0.305, h * 0.76), (k * 0.7, s * 0.305, h * 0.76), (k * 0.7, s * 0.305, h * 0.85), (-k * 0.7, s * 0.305, h * 0.85)],
                   BLACK, (0, s, 0))
            f.quad(B, [(-k * 0.6, s * 0.305, h * 0.35), (k * 0.6, s * 0.305, h * 0.35), (k * 0.6, s * 0.305, h * 0.65), (-k * 0.6, s * 0.305, h * 0.65)],
                   WHITE, (0, s, 0))


def bin_(B, x, z):
    x, y = at(x, z)
    with mt.tier(B, "md"):
        disc(B, x, y, 0.24, STEP, 0.29, STEP + 0.85, 8, SEAT)
        disc(B, x, y, 0.31, STEP + 0.85, 0.27, STEP + 0.95, 8, GALV, tip=STEP + 0.95)


def pillar(B, x, z, dx, dz):
    """Information pillar at the bridge stair, 3.3 m: pale faces with the network map, steel edges, a dark lit header."""
    f = Frame(x, z, dx, dz, up=STEP)
    with mt.tier(B, "lo"):
        f.box(B, -0.6, 0.6, -0.12, 0.12, 0.25, 2.65, WHITE, top=False, bottom=True)
        f.box(B, -0.62, 0.62, -0.14, 0.14, 2.65, 3.3, NAVY, bottom=True)
    with mt.tier(B, "md"):
        for a in (-0.63, 0.63):
            f.box(B, a - 0.05, a + 0.05, -0.1, 0.1, 0, 3.2, ALU)
    with mt.tier(B, "hi"):
        for s in (-1, 1):
            q = lambda a0, a1, z0, z1, tint, o=0.125: f.quad(B, [(a0, s * o, z0), (a1, s * o, z0), (a1, s * o, z1), (a0, s * o, z1)], tint, (0, s, 0))
            q(-0.5, 0.5, 2.8, 3.15, (0.36, 0.09, 0.10), 0.145)              # the lit line of departures
            q(-0.45, -0.2, 2.3, 2.5, RED)
            q(-0.45, 0.45, 1.05, 2.2, (0.84, 0.86, 0.84))
            q(-0.3, -0.26, 1.2, 2.1, RED, 0.13)                            # the lines on the map
            q(-0.26, 0.3, 1.6, 1.64, (0.15, 0.30, 0.62), 0.13)
            q(0.1, 0.14, 1.15, 1.6, RED, 0.13)
            q(-0.45, 0.45, 0.45, 0.95, (0.86, 0.86, 0.84))


def map_board(B, x, z, dx, dz):
    """White timetable cabinet on the ground, 1.3 x 2.2 m, two posters a side."""
    f = Frame(x, z, dx, dz, up=STEP)
    with mt.tier(B, "md"):
        f.box(B, -0.65, 0.65, -0.1, 0.1, 0, 2.2, PALE)
    with mt.tier(B, "hi"):
        for s in (-1, 1):
            for a in (-0.31, 0.31):
                f.quad(B, [(a - 0.26, s * 0.105, 0.8), (a + 0.26, s * 0.105, 0.8), (a + 0.26, s * 0.105, 1.95), (a - 0.26, s * 0.105, 1.95)], STEEL, (0, s, 0))
                f.quad(B, [(a - 0.22, s * 0.11, 0.85), (a + 0.22, s * 0.11, 0.85), (a + 0.22, s * 0.11, 1.9), (a - 0.22, s * 0.11, 1.9)], WHITE, (0, s, 0))


def zone_sign(B, x, z):
    """Parking-lane sign on the kerb side: white plate over a red one, facing along the lane."""
    f = Frame(x, z, 0.6, -0.8, up=STEP)
    with mt.tier(B, "md"):
        f.box(B, -0.025, 0.025, -0.025, 0.025, 0, 2.7, GALV)
        f.box(B, -0.15, 0.15, -0.04, -0.026, 2.1, 2.68, WHITE, bottom=True)
        f.box(B, -0.15, 0.15, -0.04, -0.026, 1.65, 2.08, RED, bottom=True)


def fence(B, line):
    """Chain-link fence towards Crowchild Trail, 1.5 m: posts each 3 m, top and bottom rail; the mesh is too fine to draw."""
    for (xa, za), (xb, zb) in zip(line, line[1:]):
        L = math.hypot(xb - xa, zb - za)
        n = round(L / 6)
        with mt.tier(B, "hi"):
            for i in range(2 * n):
                f = Frame(xa + (xb - xa) * i / 2 / n, za + (zb - za) * i / 2 / n, xb - xa, zb - za, up=-0.16)
                f.box(B, -0.03, 0.03, -0.03, 0.03, -0.1, 1.5, GALV)
        for i in range(n):
            f = Frame(xa + (xb - xa) * i / n, za + (zb - za) * i / n, xb - xa, zb - za, up=-0.16)
            for z, tag in ((1.46, "md"), (0.8, "hi"), (0.12, "hi")):
                with mt.tier(B, tag):
                    f.box(B, 0, L / n, -0.012, 0.012, z, z + 0.03, GALV)


def row(a, b, n):
    return [(a[0] + (b[0] - a[0]) * i / (n - 1), a[1] + (b[1] - a[1]) * i / (n - 1)) for i in range(n)]


BOLLARDS = [(-235.2, -1001.0), (-232.6, -995.7), (-229.1, -990.7), (-225.8, -987.0), (-222.1, -983.9), (-218.3, -981.1), (-214.1, -977.9), (-210.7, -975.5),
            *row((-207.4, -973.2), (-163.8, -941.0), 14), (-139.8, -924.3), (-136.0, -922.2), (-128.0, -920.7), (-124.0, -921.1), (-120.0, -922.1),
            (-116.0, -923.1), (-112.3, -924.1), (-108.4, -924.9), (-101.9, -924.4)]


def build(B):
    slab(B, ISLAND, SLAB)
    slab(B, KERBSIDE, TAN)
    flat_shelter(B, Frame(-198.7, -989.0, 0.82, 0.57))
    arched(B, Frame(-176.8, -973.9, 0.70, 0.72), 5.6, 2.8, 3, 5)
    arched(B, Frame(-162.9, -964.4, 0.67, 0.74), 8.5, 2.8, 4, 7)
    blue_shelter(B, Frame(-157.8, -934.6, 0.81, 0.585))
    for x, z in ((-217.1, -1004.7), (-193.4, -988.2), (-171.2, -971.1), (-153.9, -958.4)):
        lamp(B, x, z, True)
    for x, z in ((-204.7, -969.3), (-188.0, -956.0), (-164.2, -938.5), (-145.4, -925.8), (-102.3, -922.2)):
        lamp(B, x, z, False, (-1, 0.1))
    for p in BOLLARDS:
        bollard(B, *p)
    concrete_bench(B, -209.5, -998.4, 0.83, -0.55)
    concrete_bench(B, -202.2, -992.4, 0.45, -0.89)
    post_box(B, -194.9, -986.7, 0.82, 0.57, BOX)
    bin_(B, -195.8, -987.4)
    map_board(B, -192.3, -987.6, 0.82, 0.57)
    post_box(B, -155.2, -959.0, 0.82, 0.57, RED, 1.2, 0.5)
    post_box(B, -154.7, -959.7, 0.82, 0.57, BOX, 1.2, 0.5)
    post_box(B, -155.4, -956.3, 0.82, 0.57, BOX)
    bin_(B, -154.3, -956.0)
    pillar(B, -152.1, -957.4, 0.25, -0.97)
    for p in ((-215.2, -974.7), (-188.9, -955.2), (-175.0, -944.7), (-168.3, -939.8)):
        zone_sign(B, *p)
    fence(B, [(-215.0, -1028.0), (-196.0, -1012.0), (-180.0, -998.3), (-166.5, -988.0), (-145.0, -972.8), (-121.0, -954.5), (-100.0, -937.5)])


def settle(obj):
    """Lower the finished model onto the ground: each vertex by the terrain height under it. The slabs get back their even colour (the
    baked shade of the kerb stones ran over whole triangles) and shade smoothly over the slope."""
    worst = 0.0
    for ob in filter(None, (obj, bpy.data.objects.get(f"{obj.name}_lo_only"))):
        me, col = ob.data, ob.data.color_attributes["Col"].data
        for p in me.polygons:
            if abs(p.normal.z) < 0.99 or any(abs(me.vertices[i].co.z - STEP) > 1e-3 for i in p.vertices):
                continue
            c = col[p.loop_start].color
            tint = SLAB if c[0] / c[2] < 1.4 else TAN     # linear red over blue: 1.2 and 1.8
            for k in p.loop_indices:
                col[k].color = (*(mk.lin(t) for t in tint), 1.0)
            p.use_smooth = True
            if ob is obj:                                # a triangle must not sink under the paths drawn below it (-0.05)
                mean = sum(od.ground(ORIGIN, *me.vertices[i].co[:2]) for i in p.vertices) / len(p.vertices)
                worst = max(worst, od.ground(ORIGIN, *p.center[:2]) - mean)
        for v in me.vertices:
            v.co.z += od.ground(ORIGIN, v.co.x, v.co.y) + ROAD
    print("worst slab sag under the ground", round(worst, 3))
    assert worst < 0.1, worst


def main(render=True):
    out = os.environ.get("MK_OUT") or HERE
    mk.reset()
    B = mk.Builder()
    build(B)
    obj = mk.finish(B, CODE)
    settle(obj)
    bud, lods = mt.export(obj, out, CODE, 10_000, 250_000)
    meta = mk.write_meta(out, CODE, {"centroid_latlon": list(ORIGIN), "osm": {"id": "way/4651974"}}, 9.6, bud, 0, lods=lods,
                         name="Brentwood station bus loop: platforms, shelters, lamps, bollards",
                         osm_ways={"island": "way/275853548", "kerb-side platform": "way/275854079", "blue shelter": "way/1353419467"},
                         note="City aerial of Sep 2026 (about 0.3 m), photos of 2025-2026; clear shelter panes and the fence mesh are not drawn")
    if render:
        mk.render_setup()[0].location.z = -3.0
        eye = lambda x, z, h: (*at(x, z), od.ground(ORIGIN, *at(x, z)) + h)
        cams = {"overview": ((*at(-150, -905), 38.0), eye(-178, -970, 0), 38.0), "island": (eye(-141, -944, 7.0), eye(-172, -972, 0), 24.0),
                "kerbside": (eye(-177.4, -937.8, 2.5), eye(-157, -934.8, 1.2), 32.0), "from_P": (eye(-209, -964.5, 2.5), eye(-197, -989, 1.6), 40.0)}
        only = os.environ.get("MK_CAMS")
        for name, cam in cams.items():
            if not only or name in only.split(","):
                mk.render(os.path.join(out, "renders", "view_only", f"{name}.png"), cam, (960, 640))
    print("MODEL", json.dumps({k: meta[k] for k in ("triangles", "bytes")}), {k: v["triangles"] for k, v in lods.items()})
    return meta


if __name__ == "__main__":
    main()
