"""STR_OUTDOOR_W site frame (viewer projection, terrain heights) and the solids every item is built from.
Imported by build.py."""

import json
import math
import os

import bmesh
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
LAT0, LON0 = 51.0770, -114.1360
_R, _RAD = 6371008.8, math.pi / 180
KX, KY = _RAD * _R * math.cos(51.078 * _RAD), _RAD * _R        # viewer projection (campus/model.ts)
T = json.load(open(os.path.join(HERE, "..", "..", "data", "terrain.json")))

# map ground below the terrain height (viewer/src/map/ground/osmGround.ts MAP_KINDS)
LAWN, PAVED = -0.95, -0.73
FLOOR_PAD = -0.50               # the Kananaskis floor plan's own lawn, drawn at the tunnel pavilion


def terrain(x, z):
    """Python copy of viewer/src/map/ground/terrain.ts y(): world x east, z south."""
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
# B is an ak.Kit; faces go to the (tier tag, library material) last set by use(). Colours are tints on
# cf_trim_white (painted parts) or on the textured paving and stucco; glass uses its library colour.
ONE = (1, 1, 1)


def use(B, tag, mat="cf_trim_white"):
    B.cur = (tag, mat)


def face(B, pts, tint=ONE, out=None):
    with B.tinted(tint):
        B.face(*B.cur, pts, out)


def hull(B, pts, tint):
    bm = bmesh.new()
    for p in pts:
        bm.verts.new([float(c) for c in p])
    bmesh.ops.convex_hull(bm, input=bm.verts)
    c = np.mean(np.array(pts, float), 0)
    for f in bm.faces:
        q = [v.co[:] for v in f.verts]
        face(B, q, tint, out=tuple(np.mean(q, 0) - c))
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
