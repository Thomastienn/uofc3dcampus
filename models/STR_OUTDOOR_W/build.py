"""STR_OUTDOOR_W: outdoor landmarks of the west side of main campus, merged into one model to save draw calls:
disc-top post and paver ring NW of the Spire, wood-fascia shelter on Collegiate Blvd (way/272968617), glass
parking pay shelter NW of Crowsnest Hall, Dining Centre to Kananaskis tunnel stair pavilion (way/1317722757),
Dining Centre yellow-furniture patio (way/1327647048) and the telecom monopole opposite Physical Plant.
Sources in refs/SOURCES.md. No lettering anywhere.

    flatpak run org.blender.Blender -b --factory-startup --python /abs/models/STR_OUTDOOR_W/build.py

Frame: +X east, +Y north, +Z up, metres; origin = centroid_latlon. The items are far apart, so each takes
its ground height from data/terrain.json (re-run after a terrain refetch).
"""

import json
import math
import os
import random
import sys

import bmesh
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "_tools"))
import modelkit as mk  # noqa: E402

CODE = os.environ.get("MK_CODE") or os.path.basename(HERE)
OUT = os.environ.get("MK_OUT") or HERE
LAT0, LON0 = 51.0770, -114.1360
_R, _RAD = 6371008.8, math.pi / 180
KX, KY = _RAD * _R * math.cos(51.078 * _RAD), _RAD * _R        # viewer projection (campus/model.ts)
O = {"centroid_latlon": [LAT0, LON0]}
T = json.load(open(os.path.join(HERE, "..", "..", "data", "terrain.json")))

# map ground below the terrain height (viewer/src/map/osmGround.ts MAP_KINDS)
LAWN, PAVED = -0.95, -0.73
FLOOR_PAD = -0.50               # the Kananaskis floor plan's own lawn, drawn at the tunnel pavilion


def terrain(x, z):
    """Python copy of viewer/src/map/terrain.ts y(): world x east, z south."""
    nx, nz, s = T["nx"], T["nz"], T["step"]
    a = min(max((x - T["x0"] - s / 2) / s, 0), nx - 1)
    b = min(max((z - T["z0"] - s / 2) / s, 0), nz - 1)
    i, j = min(int(a), nx - 2), min(int(b), nz - 2)
    fu, fv = a - i, b - j
    h = lambda i, j: T["heights"][j * nx + i] / 10
    h00, h11 = h(i, j), h(i + 1, j + 1)
    if fu >= fv:
        return h00 + fu * (h(i + 1, j) - h00) + fv * (h11 - h(i + 1, j))
    return h00 + fv * (h(i, j + 1) - h00) + fu * (h11 - h(i, j + 1))


def world(lat, lon):
    return ((lon - (-114.13)) * KX, -(lat - 51.078) * KY)


Y0 = terrain(*world(LAT0, LON0))


def at(lat, lon):
    """(x, y) of a coordinate in the model frame."""
    return ((lon - LON0) * KX, (lat - LAT0) * KY)


def ground(x, y, offset=LAWN):
    """Model z of the drawn ground at model (x, y)."""
    ox, oz = world(LAT0, LON0)
    return terrain(ox + x, oz - y) - Y0 + offset


class Frame:
    """Local axes at a coordinate: u along `bearing` (degrees east of north), v to its right, z above ground."""

    def __init__(self, lat, lon, bearing, offset=LAWN):
        self.o = at(lat, lon)
        a = math.radians(bearing)
        self.u, self.v = (math.sin(a), math.cos(a)), (math.cos(a), -math.sin(a))
        self.z = ground(*self.o, offset)

    def p(self, u, v, z):
        return (self.o[0] + u * self.u[0] + v * self.v[0], self.o[1] + u * self.u[1] + v * self.v[1], self.z + z)


# -------------------------------------------------------------- helpers ----
def face(B, pts, sw, tint=(1, 1, 1), out=None):
    pts = [tuple(float(c) for c in p) for p in pts]
    uv = B.uv_flat(sw, pts) or [(0.5, sum(B.strip(sw)) / 2)] * len(pts)
    f = B.face(pts, uv, tint, out)
    if len(pts) > 4:
        bmesh.ops.triangulate(B.bm, faces=[f])


def hull(B, pts, tint, sw="neutral"):
    bm = bmesh.new()
    for p in pts:
        bm.verts.new([float(c) for c in p])
    bmesh.ops.convex_hull(bm, input=bm.verts)
    c = np.mean(np.array(pts, float), 0)
    for f in bm.faces:
        q = [v.co[:] for v in f.verts]
        face(B, q, sw, tint, out=tuple(np.mean(q, 0) - c))
    bm.free()


def box(B, F, u0, u1, v0, v1, z0, z1, tint):
    hull(B, [F.p(u, v, z) for u in (u0, u1) for v in (v0, v1) for z in (z0, z1)], tint)


def circle(F, u, v, r, z, n, rot=0.0):
    return [F.p(u + r * math.cos(rot + 2 * math.pi * k / n), v + r * math.sin(rot + 2 * math.pi * k / n), z) for k in range(n)]


def frustum(B, F, u, v, z0, r0, z1, r1, tint, n=8):
    hull(B, circle(F, u, v, r0, z0, n) + circle(F, u, v, r1, z1, n), tint)


def bar(B, a, b, r, tint):
    """Thin square bar between two model-frame points."""
    a, b = np.array(a, float), np.array(b, float)
    t = (b - a) / np.linalg.norm(b - a)
    s = np.cross(t, (0, 0, 1) if abs(t[2]) < 0.9 else (1, 0, 0))
    s /= np.linalg.norm(s)
    w = np.cross(t, s)
    hull(B, [p + r * (i * s + j * w) for p in (a, b) for i in (-1, 1) for j in (-1, 1)], tint)


# ---------------------------------------------------------- disc-top post ----
def disc_post(B):
    F = Frame(51.0780360, -114.1354010, 0)
    grey, red, rim = (0.62, 0.63, 0.64), (0.66, 0.31, 0.25), (0.80, 0.50, 0.40)
    frustum(B, F, 0, 0, -0.1, 1.85, 0.07, 1.85, (0.74, 0.60, 0.55), n=24)      # brick paver ring
    frustum(B, F, 0, 0, 0.05, 0.28, 0.14, 0.26, (0.35, 0.35, 0.36))
    frustum(B, F, 0, 0, 0.1, 0.21, 3.08, 0.13, grey, n=10)
    frustum(B, F, 0, 0, 3.04, 0.16, 3.26, 0.88, red, n=20)                     # dished underside
    frustum(B, F, 0, 0, 3.25, 0.93, 3.40, 0.93, rim, n=20)
    for k in range(4):                                                        # hanging threads under the rim
        a = math.pi / 4 + k * math.pi / 2
        bar(B, F.p(0.72 * math.cos(a), 0.72 * math.sin(a), 3.28), F.p(0.72 * math.cos(a), 0.72 * math.sin(a), 2.45), 0.012, grey)


# ------------------------------------------------ Collegiate Blvd shelter ----
WOOD_DARK, STUCCO, FRAME_GREY = (0.38, 0.27, 0.20), (0.76, 0.76, 0.73), (0.55, 0.57, 0.57)
GLASS = (0.55, 0.66, 0.66)


def shelter(B):
    # OSM way/272968617: 7.5 x 3.8 m, long axis on bearing 119; u+ = ESE, v+ = SSW (path side)
    F = Frame(51.0783519, -114.1360097, 119)
    L, W, rnd = 3.75, 1.9, random.Random(3)
    corners = [(-L, -W), (L, -W), (L, W), (-L, W)]
    for a, b in zip(corners, corners[1:] + corners[:1]):                       # deep fascia, one tint per plank
        n = round(math.dist(a, b) / 0.25)
        out = np.array(F.p((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0)) - np.array(F.p(0, 0, 0))
        for k in range(n):
            p, q = [(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n) for i in (k, k + 1)]
            s = rnd.uniform(0.82, 1.12)
            face(B, [F.p(*p, 2.25), F.p(*q, 2.25), F.p(*q, 3.17), F.p(*p, 3.17)], "neutral",
                 tuple(min(1, c * s) for c in WOOD_DARK), tuple(out))
    face(B, [F.p(*c, 2.25) for c in corners], "neutral", (0.55, 0.45, 0.36), (0, 0, -1))
    box(B, F, -L - 0.04, L + 0.04, -W - 0.04, W + 0.04, 3.16, 3.24, FRAME_GREY)
    u0, u1, v0, v1 = -3.35, 3.35, -1.45, 1.45
    box(B, F, u0, u1, v0, v1, -0.15, 0.3, (0.66, 0.66, 0.64))                  # plinth
    box(B, F, u0 + 0.03, u1 - 0.03, v0 + 0.03, v1 - 0.03, 0.29, 2.275, STUCCO)
    # road side (v = v0): glazing from the east end, a glass door, grey wall at the west end
    for k in range(5):
        a = u1 - 0.1 - k * 1.0
        box(B, F, a - 0.94, a, v0 - 0.01, v0 + 0.06, 0.34, 1.86, GLASS)
        box(B, F, a - 0.94, a, v0 - 0.01, v0 + 0.06, 1.93, 2.2, GLASS)
    for k in range(6):
        a = u1 - 0.07 - k * 1.0
        box(B, F, a - 0.045, a + 0.035, v0 - 0.05, v0 + 0.05, 0.3, 2.26, (0.85, 0.86, 0.85))
    box(B, F, u0 + 0.9, u0 + 1.5, v0 - 0.02, v0 + 0.06, 0.34, 2.2, GLASS)
    # path side (v = v1): one large window of three panes in a protruding grey frame
    box(B, F, -2.35, 0.45, v1 - 0.05, v1 + 0.16, 0.5, 2.24, FRAME_GREY)
    for k in range(3):
        box(B, F, -2.23 + k * 0.88, -1.43 + k * 0.88, v1 + 0.1, v1 + 0.175, 0.62, 2.12, GLASS)
    # west end: high window band
    for k in range(3):
        box(B, F, u0 - 0.015, u0 + 0.06, -1.3 + k * 0.9, -0.5 + k * 0.9, 1.45, 2.18, GLASS)
    # free screen wall off the west end with a square framed opening (planting seen through it)
    box(B, F, -5.12, -4.88, 0.0, 2.8, -0.15, 2.5, STUCCO)
    box(B, F, -5.16, -4.84, 0.75, 2.05, 0.8, 2.0, FRAME_GREY)
    box(B, F, -5.175, -4.825, 0.87, 1.93, 0.92, 1.88, (0.30, 0.45, 0.24))
    hull(B, [F.p(u, v, z) for z, g in ((0.05, 0.0), (0.55, 0.12))               # planter trough by the window
             for u in (-1.9 - g, 0.0 + g) for v in (2.35 - g, 2.85 + g)], (0.36, 0.37, 0.38))


# ------------------------------------------------------ parking pay shelter ----
def pay_shelter(B):
    # u+ = south along the shelter (bearing 174), v+ = west: the open front, toward the lot
    F = Frame(51.0790370, -114.1355960, 174, PAVED)
    L, W = 2.2, 0.75
    steel, teal, red, yellow = (0.62, 0.65, 0.67), (0.63, 0.78, 0.74), (0.72, 0.13, 0.13), (0.95, 0.78, 0.12)
    pad = ((-L - 0.35, -W - 0.35), (L + 0.35, -W - 0.35), (L + 0.35, 2.75), (-L - 0.35, 3.5))   # out to the bollards
    hull(B, [F.p(u, v, z) for u, v in pad for z in (-0.3, 0.02)], (0.74, 0.74, 0.72))
    for u in (-L, -0.85, 1.25, L):
        for v in (-W, W):
            box(B, F, u - 0.045, u + 0.045, v - 0.045, v + 0.045, 0.0, 2.5, steel)
    for v in (-W, W):
        box(B, F, -L - 0.05, L + 0.05, v - 0.05, v + 0.05, 2.42, 2.52, steel)
    prof = [(-0.92, 2.52), (-0.55, 2.74), (0.0, 2.84), (0.55, 2.74), (0.92, 2.52)]   # curved roof across the depth
    for k in range(4):
        u0 = -L - 0.15 + k * (2 * L + 0.3) / 4
        u1 = u0 + (2 * L + 0.3) / 4 - 0.03
        hull(B, [F.p(u, v, z) for u in (u0, u1) for v, z in prof], teal)
    for u0, u1 in ((-L, -0.85), (-0.85, 1.25), (1.25, L)):                     # back glazing
        box(B, F, u0 + 0.035, u1 - 0.035, -W - 0.015, -W + 0.015, 0.22, 2.3, (0.74, 0.84, 0.83))
    for u in (-L, L):                                                         # glazed ends
        box(B, F, u - 0.015, u + 0.015, -W + 0.035, W - 0.035, 0.22, 2.3, (0.74, 0.84, 0.83))
    for u in (-1.25, -0.2, 0.75):                                             # three red pay machines
        box(B, F, u - 0.2, u + 0.2, -0.45, -0.15, 0.0, 1.55, red)
        box(B, F, u - 0.13, u + 0.13, -0.16, -0.13, 0.95, 1.4, (0.72, 0.74, 0.76))
    box(B, F, 1.45, 2.05, -0.55, -0.1, 0.0, 1.7, (0.66, 0.68, 0.69))             # grey cabinet
    for lat, lon in ((51.0790505, -114.1356447), (51.0790316, -114.1356375), (51.0790136, -114.1356289)):
        P = Frame(lat, lon, 0, PAVED)
        frustum(B, P, 0, 0, -0.22, 0.08, 1.05, 0.08, yellow)


# ----------------------------------------------- tunnel stair pavilion ----
def pavilion(B):
    # square hut with cut corners (3.4 and 1.7 m sides, as on the Kananaskis-side floor plan outline), one long
    # face normal on bearing 104; centre triangulated from three views
    F = Frame(51.0764029, -114.1332609, 104, FLOOR_PAD)          # u+ = bearing 104, v+ = bearing 194
    tan, glass, roof = (0.72, 0.65, 0.54), (0.20, 0.24, 0.23), (0.40, 0.35, 0.30)
    R = 2.9                                                      # half width across the long faces

    def octa(r, z):
        a, b = r, 1.7 * r / R
        return [F.p(u, v, z) for u, v in ((a, -b), (a, b), (b, a), (-b, a), (-a, b), (-a, -b), (-b, -a), (b, -a))]

    hull(B, octa(R + 0.05, -0.8) + octa(R + 0.05, 0.5), (0.76, 0.73, 0.68))         # concrete base
    hull(B, octa(R - 0.1, 0.5) + octa(R - 0.1, 3.5), glass)
    low, high = octa(R - 0.07, 0), octa(R - 0.07, 3.5)
    for i in range(8):
        a, b = np.array(low[i]), np.array(low[(i + 1) % 8])
        for t, r in ((0.0, 0.1), (0.5, 0.045))[:2 - i % 2]:           # corner posts; long faces have a mullion
            p = a + (b - a) * t
            bar(B, p + (0, 0, 0.45), p + (0, 0, 3.52), r, tan)
        for z in (0.52, 1.45, 2.55, 3.46):
            bar(B, a + (0, 0, z), b + (0, 0, z), 0.05, tan)
    hull(B, octa(R + 0.35, 3.45) + octa(R + 0.35, 3.65) + octa(R * 0.62, 4.15), roof)  # ribbed skirt roof
    hull(B, octa(R * 0.58, 4.1) + octa(R * 0.58, 4.4), roof)
    hull(B, octa(R * 0.66, 4.38) + [F.p(0, 0, 5.15)], roof)
    for (z0, r0), (z1, r1) in (((3.67, R + 0.36), (4.17, R * 0.62)), ((4.4, R * 0.66), (5.17, 0.02))):
        p, q = octa(r0, z0), octa(r1, z1)
        for i in range(8):
            for k in range(4 if i % 2 == 0 else 2):                                  # standing seams
                t = k / (4 if i % 2 == 0 else 2)
                a = np.array(p[i]) + (np.array(p[(i + 1) % 8]) - np.array(p[i])) * t
                b = np.array(q[i]) + (np.array(q[(i + 1) % 8]) - np.array(q[i])) * t
                bar(B, a, b, 0.03, (0.30, 0.26, 0.22))


# ------------------------------------------------------ Dining Centre patio ----
YELLOW, SLAT, DARK = (0.97, 0.82, 0.08), (0.70, 0.53, 0.34), (0.16, 0.17, 0.18)
PATIO = (51.0759140, -114.1342490)
AXIS = 28.0                  # long axis of the OSM way; u+ = NNE (tables), u- = SSW (drum), v+ = ESE
A, C = 9.5, 6.8              # paver oval half axes


class Level(Frame):
    """A piece of furniture: stands on the paving under its own centre."""

    def __init__(self, base, u, v, turn=0.0):
        x, y, _ = base.p(u, v, 0)
        super().__init__(LAT0 + y / KY, LON0 + x / KX, AXIS + turn, PAVED)


def table_set(B, F):
    """Long table across the patio axis with a backed bench on each side."""
    box(B, F, -0.45, 0.45, -1.2, 1.2, 0.70, 0.76, SLAT)
    for v in (-1.0, 1.0):
        box(B, F, -0.35, 0.35, v - 0.04, v + 0.04, -0.05, 0.71, YELLOW)
    for s in (-1, 1):
        box(B, F, s * 0.72, s * 1.12, -1.15, 1.15, 0.40, 0.46, SLAT)
        for v in (-1.0, 1.0):
            box(B, F, s * 0.72, s * 1.2, v - 0.05, v + 0.05, -0.05, 0.41, YELLOW)
            bar(B, F.p(s * 1.1, v, 0.4), F.p(s * 1.3, v, 0.9), 0.035, YELLOW)
        hull(B, [F.p(s * (u + d), v, z) for u, z in ((1.16, 0.55), (1.30, 0.9)) for d in (0, 0.05) for v in (-1.15, 1.15)], SLAT)


def patio(B):
    base = Frame(*PATIO, AXIS, PAVED)
    n, rings = 32, (0.0, 0.25, 0.5, 0.75, 1.0)

    def P(k, r, lift=0.0):                       # paving follows the terrain vertex by vertex
        a = 2 * math.pi * k / n
        x, y, _ = base.p(r * A * math.cos(a), r * C * math.sin(a), 0)
        return (x, y, ground(x, y, PAVED) + lift)

    for k in range(n):
        for r0, r1 in zip(rings, rings[1:]):
            q = [P(k, r0), P(k, r1), P(k + 1, r1), P(k + 1, r0)]
            tint = (0.66, 0.67, 0.69) if r1 < 1 else (0.58, 0.59, 0.61)
            face(B, q[:3], "neutral", tint, (0, 0, 1))
            if r0:
                face(B, [q[0], q[2], q[3]], "neutral", tint, (0, 0, 1))
        a = 2 * math.pi * (k + 0.5) / n
        out = np.array(base.p(math.cos(a), math.sin(a), 0)) - np.array(base.p(0, 0, 0))
        face(B, [P(k, 1, -0.35), P(k + 1, 1, -0.35), P(k + 1, 1), P(k, 1)], "neutral", (0.55, 0.55, 0.55), tuple(out))
    # white stone drum filled with boulders, curved benches round it
    D = Level(base, -4.6, 0.3)
    frustum(B, D, 0, 0, -0.1, 1.35, 0.78, 1.35, (0.93, 0.93, 0.91), n=20)
    rnd = random.Random(5)
    for u, v in ((0, 0), (0.75, 0.15), (-0.7, 0.35), (0.2, 0.8), (-0.25, -0.75), (0.6, -0.55), (-0.8, -0.35)):
        hull(B, [D.p(u + rnd.uniform(-0.34, 0.34), v + rnd.uniform(-0.34, 0.34), z + rnd.uniform(-0.05, 0.05))
                 for z in (0.72, 0.72, 0.72, 0.72, 0.9, 0.9, 1.02)], rnd.choice(((0.72, 0.66, 0.56), (0.62, 0.58, 0.52))))
    for start in (20, 110, 200, 290):                                       # four arcs of 56 degrees
        arc = [math.radians(start + 14 * i) for i in range(5)]
        pt = lambda a, r, z: D.p(r * math.cos(a), r * math.sin(a), z)
        sec = [[pt(t, r, z) for r, z in ((2.45, 0.40), (2.95, 0.40), (2.95, 0.47), (2.45, 0.47))] for t in arc]
        mid = [np.mean(q, 0) for q in sec]
        for i in range(4):                                          # one strip, no faces between segments
            c = (mid[i] + mid[i + 1]) / 2
            for k in range(4):
                q = [sec[i][k], sec[i][(k + 1) % 4], sec[i + 1][(k + 1) % 4], sec[i + 1][k]]
                face(B, q, "neutral", SLAT, tuple(np.mean(q, 0) - c))
        for i, j in ((0, 1), (4, 3)):
            face(B, sec[i], "neutral", SLAT, tuple(mid[i] - mid[j]))
        for a in (arc[0] + 0.12, arc[-1] - 0.12):
            hull(B, [pt(a + d, r, z) for d in (-0.035, 0.035) for r in (2.5, 2.9) for z in (-0.05, 0.41)], YELLOW)
    for u, v in ((0.9, 2.5), (4.9, 2.4), (1.2, -2.6), (5.0, -2.4)):
        table_set(B, Level(base, u, v))
    for v in (-0.9, 0.9):                                                   # wide loungers at the far end
        F = Level(base, 7.7, v)
        box(B, F, -0.65, 0.15, -0.75, 0.75, 0.32, 0.40, SLAT)
        hull(B, [F.p(u + d, w, z) for u, z in ((0.15, 0.36), (0.85, 0.95)) for d in (0, 0.09) for w in (-0.75, 0.75)], SLAT)
        for w in (-0.68, 0.68):
            box(B, F, -0.6, 0.7, w - 0.05, w + 0.05, -0.05, 0.33, YELLOW)
    F = Level(base, 7.0, -3.4)                                              # dark bin cabinet
    box(B, F, -0.35, 0.35, -0.8, 0.8, -0.05, 1.15, DARK)
    box(B, F, -0.4, 0.4, -0.85, 0.85, 1.14, 1.22, (0.35, 0.37, 0.4))
    for k in range(9):                                                      # black bollard lights on the edge
        a = math.radians(15 + 40 * k)
        F = Level(base, 0.93 * A * math.cos(a), 0.93 * C * math.sin(a))
        frustum(B, F, 0, 0, -0.05, 0.14, 0.08, 0.14, (0.75, 0.75, 0.73), n=6)
        frustum(B, F, 0, 0, 0.05, 0.065, 0.95, 0.065, DARK, n=6)
        frustum(B, F, 0, 0, 0.94, 0.12, 1.05, 0.09, DARK, n=6)


# -------------------------------------------------------- telecom monopole ----
def mast(B):
    F = Frame(51.0757257, -114.1436333, 90)                    # u+ = east, v+ = south
    pole, steel, panel = (0.80, 0.81, 0.82), (0.55, 0.57, 0.58), (0.90, 0.90, 0.88)
    frustum(B, F, 0, 0, -0.1, 0.62, 0.15, 0.62, steel, n=12)
    frustum(B, F, 0, 0, 0.1, 0.47, 25.8, 0.30, pole, n=12)
    frustum(B, F, 0, 0, 25.7, 0.12, 27.6, 0.10, pole)
    bar(B, F.p(0, 0, 27.5), F.p(0, 0, 28.7), 0.025, steel)
    for z0, z1, turn in ((16.4, 18.6, 0), (20.4, 22.0, 40), (23.6, 26.0, 0)):    # antenna tiers
        for k in range(6):
            a = math.radians(turn + 60 * k)
            c, s = math.cos(a), math.sin(a)
            r = 0.82
            hull(B, [F.p(d * c - w * s, d * s + w * c, z) for d in (r, r + 0.14) for w in (-0.13, 0.13) for z in (z0, z1)], panel)
            for z in (z0 + 0.25, z1 - 0.25):
                bar(B, F.p(0.27 * c, 0.27 * s, z), F.p((r + 0.05) * c, (r + 0.05) * s, z), 0.03, steel)
    # equipment cabinet on its pad, west of the pole
    box(B, F, -4.5, -2.2, 0.6, 2.8, -0.15, 0.25, (0.68, 0.68, 0.66))
    box(B, F, -4.3, -2.4, 0.75, 2.45, 0.24, 2.85, (0.72, 0.73, 0.72))
    box(B, F, -4.38, -2.32, 0.67, 2.53, 2.84, 2.95, (0.80, 0.81, 0.80))
    box(B, F, -3.55, -2.65, 2.44, 2.49, 0.35, 2.4, (0.76, 0.74, 0.70))           # door, south face
    for u in (-4.05, -3.9, -3.75):
        box(B, F, u, u + 0.06, 2.44, 2.5, 0.3, 2.75, steel)
    # gravel pen with a chain-link fence (posts, rails and wires: the material is opaque)
    box(B, F, -5.15, 1.05, -1.4, 3.9, -0.12, 0.05, (0.60, 0.58, 0.55))
    ring = [(-5.15, -1.4), (1.05, -1.4), (1.05, 3.9), (-5.15, 3.9)]
    for side, (a, b) in enumerate(zip(ring, ring[1:] + ring[:1])):
        n = max(1, round(math.dist(a, b) / 1.5))
        for k in range(n):
            u, v = a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n
            bar(B, F.p(u, v, -0.05), F.p(u, v, 2.15), 0.04, steel)
        for z, r in ((0.12, 0.012), (0.5, 0.008), (0.9, 0.008), (1.3, 0.008), (1.8, 0.028), (2.12, 0.008)):
            bar(B, F.p(*a, z + 0.004 * (side % 2)), F.p(*b, z + 0.004 * (side % 2)), r, steel)


def build(B):
    for part in (disc_post, shelter, pay_shelter, pavilion, patio, mast):
        part(B)


# ----------------------------------------------------------------- pipeline ----
VIEWS = {"disc": (disc_post, (51.078036, -114.135401), 9), "shelter": (shelter, (51.0783519, -114.1360097), 13),
         "pay": (pay_shelter, (51.079037, -114.135596), 9), "pavilion": (pavilion, (51.0764032, -114.1332628), 14),
         "patio": (patio, PATIO, 22), "mast": (mast, (51.0757257, -114.1436333), 30)}
EXTRA = {"name": "Outdoor features (west campus)",
         "note": "positions from OpenStreetMap and Apple Look Around triangulation; patio layout from a UCalgary news photo "
                 "(its compass orientation inferred); sources in refs/SOURCES.md",
         "credit": "(c) OpenStreetMap contributors"}


def save_blend():
    mk.bpy.context.preferences.filepaths.save_version = 0
    mk.bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, f"{CODE}.blend"), compress=True)
    mk.bpy.ops.file.make_paths_relative()
    mk.bpy.ops.wm.save_mainfile(compress=True)


def main(render=True, max_tris=16000, max_bytes=250_000):
    g = T["heights"][5 * T["nx"] + 7] / 10                      # the terrain copy returns the grid points
    assert abs(terrain(T["x0"] + 7.5 * T["step"], T["z0"] + 5.5 * T["step"]) - g) < 1e-9
    mk.reset()
    B = mk.Builder()
    build(B)
    obj = mk.finish(B, CODE)
    path = mk.export_glb(obj, os.path.join(OUT, f"{CODE}.glb"))
    zs = [v.co.z for v in obj.data.vertices]
    meta = mk.write_meta(OUT, CODE, O, round(max(zs), 1), mk.budget(path, max_tris, max_bytes), 0, **EXTRA)
    save_blend()
    if render:
        mk.render_setup()
        for name, (_, ll, d) in VIEWS.items():
            x, y = at(*ll)
            obj.location.z = -ground(x, y)          # this item's lawn onto the render ground (after the save)
            mk.render(os.path.join(OUT, "renders", f"{name}.png"),
                      ((x + d * 0.7, y - d * 0.65, d * 0.45), (x, y, 12 if name == "mast" else 1), 35.0), (640, 440))
    print("MODEL", meta)
    return meta


if __name__ == "__main__":
    main()
