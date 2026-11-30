"""ART_L_STRADDLE: "L-Straddle", Marc Mellon: life-size bronze of a young gymnast holding a straddle
L-support on a pommel horse, beside the walk from the Olympic Arch to Kinesiology
(OSM node/2762720959). References in refpack/REFS.md. Only a close-up of the head was found, so
the pose, the plinth and the orientation are [inferred] from the title and the description.

Run inside Blender (headless is fine), from any .blend:
    import runpy; ns = runpy.run_path("/abs/models/ART_L_STRADDLE/build.py"); result = ns["main"]()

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


O = {"centroid_latlon": [51.0780992, -114.1325428], "osm": {"id": "node/2762720959"}}
REFS = 0                        # committable reference photos in refs/ (all photos are view-only)
EXTRA = {"name": "L-Straddle", "artist": "Marc Mellon"}

# ---------------------------------------------------------------- BUILD ----
BRONZE = (0.62, 0.5, 0.36)      # sRGB tint on `metal_light` (192): dark grey-brown bronze [seen, ref lstraddle]
HEIGHT = 2.28                   # top of the head [inferred]
SPAN = 2.0
YAW = -60.0                     # horse axis along the walk, degrees CCW from east [inferred, aerial]
PLINTH = 0.2                    # [inferred]
TOP = PLINTH + 1.15             # pommel horse top: competition height 1.15 m [inferred]


def P(u, v, z):
    """(u along the horse, v across it, z) -> model."""
    a = math.radians(YAW)
    return (u * math.cos(a) - v * math.sin(a), u * math.sin(a) + v * math.cos(a), z)


def build(B):
    hull(B, [P(u, v, z) for u in (-1.0, 1.0) for v in (-0.45, 0.45) for z in (0, PLINTH)], "concrete")
    hull(B, [P(u, v, z) for u in (-0.8, 0.8) for v in (-0.18, 0.18) for z in (TOP - 0.3, TOP)], "metal_light", BRONZE)
    for s in (-1, 1):                                       # splayed legs of the horse
        hull(B, [P(s * 0.45 + du, dv, TOP - 0.3) for du in (-0.1, 0.1) for dv in (-0.1, 0.1)] +
             [P(s * 0.6 + du, dv, PLINTH) for du in (-0.08, 0.08) for dv in (-0.28, 0.28)], "metal_light", BRONZE)
        hull(B, [P(s * 0.2 + du, dv, TOP + dz) for du in (-0.03, 0.03) for dv in (-0.15, 0.15) for dz in (0, 0.12)],
             "metal_light", BRONZE)                         # pommels
    zh, zs = TOP + 0.17, TOP + 0.6                          # hips, shoulders
    hull(B, [P(x, y, zh) for x, y, _ in ring((0, 0.02), (0.15, 0.09), 0, 6)] +
         [P(x, y, zs) for x, y, _ in ring((0, -0.02), (0.19, 0.09), 0, 6)], "metal_light", BRONZE)   # torso
    hull(B, [P(x, y, z) for x, y, z in ring((0, -0.03), 0.05, zs - 0.02, 5) + ring((0, -0.03), (0.09, 0.1), zs + 0.14, 6) +
             ring((0, -0.03), (0.09, 0.1), zs + 0.24, 6) + ring((0, -0.03), 0.05, zs + 0.33, 5)],
         "metal_light", BRONZE)                             # neck and head
    for s in (-1, 1):
        pipe(B, [P(s * 0.2, 0, TOP + 0.12), P(s * 0.2, -0.01, zs - 0.04)], 0.045, "metal_light", BRONZE, n=5)   # arms
        a = math.radians(35 * s)                            # straddle legs, horizontal, forward (+v)
        pipe(B, [P(s * 0.08, 0.05, zh + 0.02), P(s * 0.08 + 0.85 * math.sin(a), 0.05 + 0.85 * math.cos(a), zh + 0.12)],
             0.065, "metal_light", BRONZE, n=5)


CAMERAS = {"walk_s": (((1.5, -4.5, 1.6), (0.0, 0.0, 1.5), 35.0), (960, 640))}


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
