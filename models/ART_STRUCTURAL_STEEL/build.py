"""ART_STRUCTURAL_STEEL: "Structural Steel", the yellow steel-connection teaching sculpture beside
Engineering Block F (OSM node/2762720966); a CISC Alberta teaching aid of 1997 in the style of
Duane Ellifritt's steel sculpture. References in refpack/REFS.md. The origin is the centre of the
yellow frame on the Esri aerial, 2.7 m WNW of the OSM node.

Run inside Blender (headless is fine), from any .blend:
    import runpy; ns = runpy.run_path("/abs/models/ART_STRUCTURAL_STEEL/build.py"); result = ns["main"]()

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


O = {"centroid_latlon": [51.0792513, -114.1323288], "osm": {"id": "node/2762720966"}}
REFS = 0                        # committable reference photos in refs/ (none found)
EXTRA = {"name": "Structural Steel", "note": "placed on the Esri aerial position, 2.7 m WNW of the OSM node"}

# ---------------------------------------------------------------- BUILD ----
YELLOW = (1.0, 0.78, 0.12)      # sRGB tint on `neutral`: safety yellow [seen, Esri aerial]
HEIGHT = 3.3                    # [inferred: Ellifritt sculptures are ~3-3.7 m; aerial shadow ~2x lamp ratio]
SPAN = 3.6
YAW = -8.0                      # grid rotation, degrees CCW from east [seen, aerial]
G = 0.65                        # half spacing of the "#" grid [seen, ~1.3 m on the aerial]
ZB = 2.55                       # beam underside [inferred]


def beam(B, a, b, d=0.35, w=0.18):
    """Wide-flange member a->b as a box (flange w, depth d)."""
    a, b = np.array(a, float), np.array(b, float)
    u = (b - a) / np.linalg.norm(b - a)
    side = np.cross((0, 0, 1), u) if abs(u[2]) < 0.9 else np.array([1.0, 0, 0])
    side /= np.linalg.norm(side)
    up = np.cross(u, side)
    hull(B, [p + sw * side * w / 2 + su * up * d / 2 for p in (a, b) for sw in (-1, 1) for su in (-1, 1)],
         "neutral", YELLOW)


def P(x, y, z):
    a = math.radians(YAW)
    return (x * math.cos(a) - y * math.sin(a), x * math.sin(a) + y * math.cos(a), z)


def build(B):
    hull(B, box((0, 0, 0.075), (3.4, 3.4, 0.15), YAW), "concrete")          # slab [inferred]
    z = ZB + 0.175
    for s in (-1, 1):
        beam(B, P(-1.8, s * G, z), P(1.8, s * G, z))                         # E-W pair
        beam(B, P(s * G, -1.8, z + 0.36), P(s * G, 1.8, z + 0.36))           # N-S pair, framing on top
    for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
        beam(B, P(sx * G, sy * G, 0.15), P(sx * G, sy * G, HEIGHT), d=0.25, w=0.25)   # columns
    beam(B, P(G, -G, 1.4), P(1.8, -G, z - 0.2), d=0.15, w=0.15)              # knee brace [inferred]
    beam(B, P(-G, G, 1.4), P(-G, 1.8, z + 0.16), d=0.15, w=0.15)


CAMERAS = {"walk_sw": (((-7.0, -8.0, 1.6), (0.0, 0.0, 1.8), 30.0), (960, 640))}


# ----------------------------------------------------------------- pipeline ----
def main(render=True, max_tris=1500, max_bytes=250_000):
    mk.reset()
    B = mk.Builder()
    build(B)
    obj = mk.finish(B, CODE)
    path = mk.export_glb(obj, os.path.join(OUT, f"{CODE}.glb"))
    meta = mk.write_meta(OUT, CODE, O, HEIGHT, mk.budget(path, max_tris, max_bytes), REFS, **EXTRA)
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
