"""ART_ROCK_E: one of "The Rocks", the limestone glacial erratics students have painted since 1968
(first outside MacEwan Hall, moved during the Swann Mall works), on the lawn on Swann Mall's east end, between HNSC and Science A
(node/13137113868). References in refpack/REFS.md. Paint changes all the time: faces get random colours
from a typical palette.

Run inside Blender (headless is fine), from any .blend:
    import runpy; ns = runpy.run_path("/abs/models/ART_ROCK_E/build.py"); result = ns["main"]()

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


O = {"centroid_latlon": [51.0784161, -114.128438], "osm": {"id": "node/13137113868"}}
REFS = 0                        # committable reference photos in refs/ (none found)
EXTRA = {"name": "The Rock (painted)", "note": "placed on the Esri aerial position of the painted rock, 2.1 m NNE of the OSM node"}

# ---------------------------------------------------------------- BUILD ----
SIZE = (2.8, 2.2, 1.5)          # length, width, height [plan seen on Esri/Bing aerials; height inferred]
YAW = 20.0                     # long axis, degrees CCW from east [seen, aerial]
HEIGHT = SIZE[2]
SPAN = SIZE[0]
# paint palette (sRGB tints on `neutral`): red, white, yellow, blue, black; red most common [seen, aerials]
PAINT = ((0.85, 0.15, 0.12),) * 3 + ((1, 1, 1),) * 2 + ((0.95, 0.8, 0.2), (0.2, 0.35, 0.75), (0.15, 0.15, 0.15))


def build(B):
    rnd = random.Random(7)
    a = math.radians(YAW)
    pts = []
    for z, k in ((0.0, 1.0), (0.45, 1.08), (0.8, 0.85), (1.0, 0.4)):      # flat bottom, bulging, rounded top
        for i in range(8):
            t = 2 * math.pi * (i + rnd.uniform(-0.25, 0.25)) / 8
            x = SIZE[0] / 2 * k * math.cos(t) * rnd.uniform(0.85, 1.05)
            y = SIZE[1] / 2 * k * math.sin(t) * rnd.uniform(0.85, 1.05)
            pts.append((x * math.cos(a) - y * math.sin(a), x * math.sin(a) + y * math.cos(a),
                        SIZE[2] * z * (rnd.uniform(0.9, 1.0) if z else 1)))
    bm = bmesh.new()                                    # hull, then one paint colour per face
    for p in pts:
        bm.verts.new(p)
    bmesh.ops.convex_hull(bm, input=bm.verts)
    c = np.mean(pts, 0)
    for f in bm.faces:
        q = [v.co[:] for v in f.verts]
        face(B, q, "neutral", rnd.choice(PAINT), out=tuple(np.mean(q, 0) - c))
    bm.free()


CAMERAS = {}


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
