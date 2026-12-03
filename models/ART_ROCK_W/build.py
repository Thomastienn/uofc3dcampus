"""ART_ROCK_W: one of "The Rocks", the limestone glacial erratics students have painted since 1968
(first outside MacEwan Hall, moved during the Swann Mall works), in the Swann Mall plaza between MacEwan Student Centre and the TFDL
(node/2762619752). References in refpack/REFS.md. Paint changes all the time: a white base coat with
two generic colour bands, never any text.

Run inside Blender (headless is fine), from any .blend:
    import runpy; ns = runpy.run_path("/abs/models/ART_ROCK_W/build.py"); result = ns["main"]()

Frame: +X east, +Y north, +Z up, metres; z = 0 ground; origin = centroid_latlon below.
"""

import math
import os
import sys

import bmesh
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "_tools"))
import blobkit as bk  # noqa: E402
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


O = {"centroid_latlon": [51.0780014, -114.1306863], "osm": {"id": "node/2762619752"}}
REFS = 0                        # committable reference photos in refs/ (none found)
EXTRA = {"name": "The Rock (painted)", "note": "at the OSM node; a ~1.5 m painted stone shows there on Bing"}

# ---------------------------------------------------------------- BUILD ----
SIZE = (1.0, 0.9, 1.3)          # width, depth, height: upright egg [seen, UC Geospatial Jul 2026 pano
                                # 51.0779871,-114.1307081 h44, against the bike rack]
YAW = -30.0                     # long axis, degrees CCW from east [seen, aerial]
HEIGHT = SIZE[2]
SPAN = SIZE[0]
# white base coat with painted bands; repainted often, so generic colours and NO text [seen, pano]
WHITE = (0.93, 0.93, 0.9)
BANDS = ((0.62, 0.7, (0.85, 0.15, 0.12)), (0.76, 0.86, (0.95, 0.8, 0.2)))    # (z0, z1 of height, sRGB)
TIER = {"hi": (16, 9), "md": (10, 5), "lo": (6, 3)}                         # sides, rings


def profile(u, c=0.4):
    """Radius factor at height fraction u: egg, widest at c, flattened base, pointed-round top."""
    return math.sqrt(max(0.0, 1 - ((u - c) / (1 - c)) ** 2)) if u >= c else 1 - 0.3 * ((c - u) / c) ** 2


def build(B, tier="hi"):
    sides, rings = TIER[tier]
    a = math.radians(YAW)
    pts = [(0.0, 0.0, SIZE[2])]
    edges = [z for z0, z1, _ in BANDS for z in (z0, z1)]       # rings on band edges: clean paint lines
    for u in sorted({j / rings for j in range(rings)} | set(edges) | {0.95, 0.985}):
        k = profile(u)
        for i in range(sides):
            t = 2 * math.pi * i / sides
            x = SIZE[0] / 2 * k * math.cos(t)
            y = SIZE[1] / 2 * k * math.sin(t)
            pts.append((x * math.cos(a) - y * math.sin(a), x * math.sin(a) + y * math.cos(a), SIZE[2] * u))
    bm = bmesh.new()
    for p in pts:
        bm.verts.new(p)
    bmesh.ops.convex_hull(bm, input=bm.verts)
    bm.verts.index_update()
    v = np.array([x.co[:] for x in bm.verts])
    f = [[x.index for x in fc.verts] for fc in bm.faces]
    bm.free()

    def paint(c, n):
        z = c[2] / SIZE[2]
        return next((col for z0, z1, col in BANDS if z0 <= z < z1), WHITE)
    bk.add(B, v, f, paint)


CAMERAS = {"walk": (((0.5, -4.5, 1.5), (0.0, 0.0, 0.6), 35.0), (480, 480))}


# ----------------------------------------------------------------- pipeline ----
def main(render=True, max_tris=1500, max_bytes=250_000):
    mk.reset()
    bud, lods = bk.export(build, CODE, OUT, max_tris, max_bytes)      # hi/md/lo glbs + <CODE>.blend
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
