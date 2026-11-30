"""ART_SPEED_SKATER: "Le Patineur de vitesse" (The Speed Skater), Germain Bergeron: a red bent-pipe
"scribble" figure on two black skate blades, east of the Olympic Oval (OSM node/2762720970).
References in refpack/REFS.md. The origin is where the Esri aerial shows the red figure, 15 m NE of
the OSM node, on the grass strip east of the paved plaza (a 2018 photo still shows it on the plaza).

Run inside Blender (headless is fine), from any .blend:
    import runpy; ns = runpy.run_path("/abs/models/ART_SPEED_SKATER/build.py"); result = ns["main"]()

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


O = {"centroid_latlon": [51.0769664, -114.1345229], "osm": {"id": "node/2762720970"}}
REFS = 0                        # committable reference photos in refs/ (all photos are view-only)
EXTRA = {"name": "Speed Skater (Le Patineur de vitesse)", "artist": "Germain Bergeron",
         "note": "placed on the Esri aerial position, 15.3 m NE of the OSM node"}

# ---------------------------------------------------------------- BUILD ----
RED = (0.86, 0.17, 0.15)        # sRGB tint on `neutral`: signal red [seen]
BLADE = (0.22, 0.22, 0.24)      # black steel blades [seen]
HEIGHT = 4.0                    # top of the raised hand [inferred: ~2.3 x the people in ref skater]
SPAN = 3.0
R = 0.08                        # pipe radius [seen, ~0.16 m against people]
YAW = 15.0                      # skating direction, degrees east of north [inferred, aerial outline]

# pipe paths in (s forward, t left, z up) [seen, ref skater; depth t inferred]
PATHS = (
    ((1.1, -0.15, 0.25), (0.75, -0.12, 0.9), (0.3, -0.1, 1.6), (-0.15, 0.0, 2.05), (0.05, 0.05, 2.5),
     (-0.25, 0.05, 2.9), (-0.8, 0.0, 3.15)),                                   # back leg, hip, torso
    ((-0.1, 0.25, 0.4), (-0.15, 0.22, 1.1), (-0.15, 0.1, 1.7), (-0.15, 0.0, 2.05)),   # front leg
    ((-0.8, 0.0, 3.15), (-0.3, -0.05, 3.6), (0.3, -0.1, 3.95)),                    # raised arm
    ((-0.8, 0.0, 3.15), (-1.25, 0.1, 3.45)),                                       # head / front hand
    ((-0.8, 0.0, 3.15), (-0.8, 0.05, 2.35), (-0.45, 0.05, 2.75)),                  # lower arm
)
BLADES = (((1.25, -0.15), 0.25, 20.0), ((-0.1, 0.25), 0.4, -10.0))   # (s, t) foot, sole height, tilt


def P(s, t, z):
    a = math.radians(YAW)
    fx, fy = math.sin(a), math.cos(a)                    # forward
    return (s * fx - t * fy, s * fy + t * fx, z)


def build(B):
    for path in PATHS:
        pipe(B, [P(*p) for p in path], R, "neutral", RED)
    for (s, t), z, tilt in BLADES:
        k = math.radians(tilt)
        pts = []
        for ds in (-0.45, 0.45):                         # 0.9 m blade plate, 0.25 m tall, tilted
            for dz in (-z, 0.05):
                for dt in (-0.03, 0.03):
                    pts.append(P(s + ds * math.cos(k), t + dt, max(0.0, z + dz + ds * math.sin(k))))
        hull(B, pts, "neutral", BLADE)


CAMERAS = {"walk_e": (((9.0, 2.5, 1.6), (0.0, 0.0, 2.0), 30.0), (720, 960))}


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
