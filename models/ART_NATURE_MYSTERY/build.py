"""ART_NATURE_MYSTERY: "Nature, an Eternal Mystery", Reinhard Skoracki, 2011: 16 ft bronze of a
standing male figure whose head and torso are hidden by two large dark triangular planes, with a
branch and two green leaves on top; round concrete plinth. South plaza of EEEL
(OSM node/10139147844). References in refpack/REFS.md.

Run inside Blender (headless is fine), from any .blend:
    import runpy; ns = runpy.run_path("/abs/models/ART_NATURE_MYSTERY/build.py"); result = ns["main"]()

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


O = {"centroid_latlon": [51.0807665, -114.1301634], "osm": {"id": "node/10139147844"}}
REFS = 0                        # committable reference photos in refs/ (all photos are view-only)
EXTRA = {"name": "Nature, an Eternal Mystery", "artist": "Reinhard Skoracki"}

# ---------------------------------------------------------------- BUILD ----
# heights scaled from ref nature (plinth 1.6 m across = 81 px/m) [seen]
BRONZE = (0.55, 0.52, 0.42)     # sRGB tint on `metal_light`: green-brown patina (legs) [seen]
PLANE = (1.0, 1.0, 0.92)        # sRGB tint on `grey_dark` (52, 56, 62): dark patinated planes [seen]
LEAF = (0.36, 0.58, 0.45)       # sRGB tint on `neutral`: verdigris leaves [seen, ref eeel1]
HEIGHT = 4.9                    # 16 ft [seen, Herringer Kiss Gallery]
SPAN = 1.8
PLINTH = 0.55                   # [seen]
HIP = 2.05                      # bottom of the planes / top of the legs [seen]


def build(B):
    hull(B, ring((0, 0), 0.8, 0, 12) + ring((0, 0), 0.8, PLINTH, 12), "concrete")
    for s in (-1, 1):                                                   # legs
        pipe(B, [(s * 0.14, 0.0, PLINTH), (s * 0.16, 0.0, 1.3), (s * 0.13, 0.02, HIP + 0.2)], 0.11, "metal_light", BRONZE, n=6)
    hull(B, ring((0, 0.02), (0.24, 0.14), HIP, 6) + ring((0, 0.02), (0.28, 0.15), 3.2, 6), "metal_light", BRONZE)
    # two flat triangles folded like a tent over the head and torso (front faces south, -y) [seen]
    apex, left, right, back = (-0.05, 0.0, 4.57), (-0.75, -0.3, 2.9), (0.8, -0.25, 2.0), (0.45, 0.75, 2.5)
    for tri in ((left, right, apex), (right, back, apex)):
        n = np.cross(np.subtract(tri[1], tri[0]), np.subtract(tri[2], tri[0]))
        n = n / np.linalg.norm(n) * 0.03
        hull(B, [np.add(p, n) for p in tri] + [np.subtract(p, n) for p in tri], "grey_dark", PLANE)
    pipe(B, [(-0.05, 0.0, 4.4), (0.0, -0.05, 4.65), (0.15, -0.05, 4.95)], 0.035, "grey_dark", PLANE, n=5)   # branch
    for c, d in (((-0.45, -0.1, 4.25), (-0.55, 0.0, -0.1)), ((0.35, -0.05, 4.45), (0.5, 0.0, 0.25))):   # leaves
        a = np.array(c)
        d = np.array(d)
        tip = a + d
        w = np.array([0.0, 0.0, 0.18]) if abs(d[2]) < 0.2 else np.array([0.0, 0.18, 0.0])
        q = [a - d * 0.45, a + w, tip, a - w]
        face(B, q, "neutral", LEAF, out=(0, -1, 0))
        face(B, q[::-1], "neutral", LEAF, out=(0, 1, 0))


CAMERAS = {"walk_s": (((-1.5, -7.0, 1.6), (0.0, 0.0, 2.6), 35.0), (640, 960))}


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
