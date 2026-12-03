"""ART_SPIRE: "Spire" (the Paperclip), Charles R. (Bob) Boyce, 1987-88: 20 m of red steel pipe,
nested inverted-U frames with ladder rungs and two long legs splayed to the ground, at the north
entrance of the Olympic Oval (OSM node/2762720973 = base of the tower). References in
refpack/REFS.md.

Run inside Blender (headless is fine), from any .blend:
    import runpy; ns = runpy.run_path("/abs/models/ART_SPIRE/build.py"); result = ns["main"]()

Frame: +X east, +Y north, +Z up, metres; z = 0 ground; origin = centroid_latlon below.
"""

import math
import os
import random
import sys

import bmesh
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "_tools"))
import mktiers as mt  # noqa: E402
import modelkit as mk  # noqa: E402

CODE = os.environ.get("MK_CODE") or os.path.basename(HERE)
OUT = os.environ.get("MK_OUT") or HERE


# -------------------------------------------------------------- helpers ----
def face(B, pts, sw, tint=(1, 1, 1), out=None):
    """Planar polygon on a swatch, or anywhere inside a plain strip (neutral) for tinting."""
    pts = [tuple(float(c) for c in p) for p in pts]
    uv = B.uv_flat(sw, pts) or [(0.5, sum(B.strip(sw)) / 2)] * len(pts)
    f = B.face(pts, uv, tint, out)
    if len(pts) > 4:
        bmesh.ops.triangulate(B.bm, faces=[f])


def hull(B, pts, sw, tint=(1, 1, 1)):
    """Closed convex solid: the convex hull of 3D points (boxes, plinths, rocks, body parts)."""
    bm = bmesh.new()
    for p in pts:
        bm.verts.new([float(c) for c in p])
    bmesh.ops.convex_hull(bm, input=bm.verts)
    c = np.mean(np.array(pts, float), 0)
    for f in bm.faces:
        q = [v.co[:] for v in f.verts]
        face(B, q, sw, tint, out=tuple(np.mean(q, 0) - c))
    bm.free()


def box(c, size, yaw=0.0):
    """8 corners of a box centred on c, size (x, y, z) before a yaw (degrees, CCW) about z."""
    a = math.radians(yaw)
    ca, sa = math.cos(a), math.sin(a)
    out = []
    for sx in (-1, 1):
        for sy in (-1, 1):
            for sz in (-1, 1):
                x, y = sx * size[0] / 2, sy * size[1] / 2
                out.append((c[0] + ca * x - sa * y, c[1] + sa * x + ca * y, c[2] + sz * size[2] / 2))
    return out


def ring(c, r, z, n=8, rot=0.0):
    """n points of a horizontal circle; r may be (rx, ry)."""
    rx, ry = (r, r) if np.isscalar(r) else r
    return [(c[0] + rx * math.cos(rot + 2 * math.pi * k / n), c[1] + ry * math.sin(rot + 2 * math.pi * k / n), z)
            for k in range(n)]


def pipe(B, pts, r, sw, tint=(1, 1, 1), n=6, caps=True):
    """Round pipe of n sides along a 3D polyline (parallel-transport frames, no twist)."""
    P = np.array(pts, float)
    m = len(P)
    T = [P[min(i + 1, m - 1)] - P[max(i - 1, 0)] for i in range(m)]
    T = [t / np.linalg.norm(t) for t in T]
    U = np.cross(T[0], (0, 0, 1) if abs(T[0][2]) < 0.9 else (1, 0, 0))
    rings = []
    for i in range(m):
        U = U - np.dot(U, T[i]) * T[i]
        U /= np.linalg.norm(U)
        V = np.cross(T[i], U)
        rings.append([P[i] + r * (math.cos(2 * math.pi * k / n) * U + math.sin(2 * math.pi * k / n) * V) for k in range(n)])
    for i in range(m - 1):
        c = (P[i] + P[i + 1]) / 2
        for k in range(n):
            q = [rings[i][k], rings[i][(k + 1) % n], rings[i + 1][(k + 1) % n], rings[i + 1][k]]
            face(B, q, sw, tint, out=tuple(np.mean(q, 0) - c))
    if caps:
        face(B, rings[0], sw, tint, out=tuple(-T[0]))
        face(B, rings[-1], sw, tint, out=tuple(T[-1]))


O = {"centroid_latlon": [51.0779009, -114.1352516], "osm": {"id": "node/2762720973"}}
REFS = 0                        # committable reference photos in refs/ (all photos are view-only)
EXTRA = {"name": "Spire (the Paperclip)", "artist": "Charles R. Boyce"}

# ---------------------------------------------------------------- BUILD ----
RED = (0.86, 0.17, 0.15)        # sRGB tint on `neutral` (236): ~ (203, 40, 35) signal red [seen]
SPAN = 20.0
HEIGHT = 20.0                   # "20 metres high (about six storeys)" [seen, everydaytourist]
R = 0.2                         # pipe radius [seen, ~0.4 m against people in ref spire2]
# nested inverted-U frames: (apex height, half base width, plane azimuth from north in degrees)
FRAMES = ((HEIGHT, 4.5, 0.0), (16.0, 3.5, 35.0), (12.0, 2.6, -30.0), (8.0, 1.8, 60.0))
# long splayed legs: tower point -> ground foot (feet seen on Esri and Bing aerials)
LEGS = (((0.0, 0.0, 7.0), (-20.4, 6.8, 0.0)), ((0.0, 0.5, 7.0), (3.5, 19.0, 0.0)))


def frame(B, h, w, az):
    """Inverted U: two straight legs and a rounded apex (radius 0.7 m) in a vertical plane."""
    d = np.array([math.sin(math.radians(az)), math.cos(math.radians(az)), 0.0])
    ra = 0.7
    slope = math.atan2(h - ra, w - ra)                  # leg angle from horizontal
    pts = [-w * d]
    for k in range(5):                                  # arc over the apex
        a = math.pi / 2 + slope - 2 * slope * k / 4     # outward normal: -d leg tangent point to +d leg
        pts.append(np.array([0, 0, h - ra]) + ra * (math.cos(a) * d + np.array([0, 0, math.sin(a)])))
    pts.append(w * d)
    pipe(B, pts, R, "neutral", RED)
    return d


def build(B):
    for i, (h, w, az) in enumerate(FRAMES):
        d = frame(B, h, w, az)
        for z in np.arange(3.5, h - 2.0, 4.0 if i == 0 else 5.0):     # ladder rungs [seen, ref spire3]
            u = w * (1 - z / h)
            pipe(B, [-u * d + (0, 0, z), u * d + (0, 0, z)], R * 0.6, "neutral", RED, caps=False)
    for a, b in LEGS:
        pipe(B, [a, b], R, "neutral", RED)
    pipe(B, [(-2.6, 0.3, 6.5), (2.6, 0.3, 6.5)], 0.32, "neutral", RED, n=8)   # fat horizontal beam [seen, ref spire1]

CAMERAS = {"walk_n": (((-6.0, 34.0, 1.7), (0.0, 0.0, 8.0), 28.0), (720, 960))}


# ----------------------------------------------------------------- pipeline ----
def main(render=True, max_tris=1500, max_bytes=250_000):
    mk.reset()
    B = mk.Builder()
    build(B)
    obj = mk.finish(B, CODE)
    bud, lods = mt.export(obj, OUT, CODE, max_tris, max_bytes)        # also _md/_lo.glb and <CODE>.blend
    meta = mk.write_meta(OUT, CODE, O, HEIGHT, bud, REFS, lods=lods, **EXTRA)
    if render:
        mk.render_setup()
        r = max(HEIGHT, SPAN) * 2.2
        mk.render(os.path.join(OUT, "renders", "overview.png"),
                  ((-r * 0.75, -r * 0.95, r * 0.6), (0.0, 0.0, HEIGHT * 0.4), 35.0), (960, 640))
        for name, (cam, size) in CAMERAS.items():
            mk.render(os.path.join(OUT, "renders", f"{name}.png"), cam, size)
    return meta


if __name__ == "__main__":
    main()
