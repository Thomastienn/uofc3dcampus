"""ART_ZIPPER: "Zipper", Katie Ohe, 1975: a kinetic sculpture of chrome-plated steel, a tall closed loop
whose two sides carry stacked discs that interleave like zipper teeth; each side turns on its own, and
spun it looks like a zipper running up or down. Students spin it for luck before exams (engineering
students are warned it does the opposite). The real piece stands in the Science Theatres foyer (OSM
node/12254026413, inside ST); this model stands outdoors on the lawn beside ST's north entrance
(OSM entrance 51.0799779, -114.1270671), 4.5 m W and 2.5 m N of it, off the footway.
No "name" in meta.json: keep it that way, so it gets no label, search entry or POI (map/places/poi.ts).

Run inside Blender (headless is fine), from any .blend:
    import runpy; ns = runpy.run_path("/abs/models/ART_ZIPPER/build.py"); result = ns["main"]()

Frame: +X east, +Y north, +Z up, metres; z = 0 ground; origin = centroid_latlon below.
"""

import math
import os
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


O = {"centroid_latlon": [51.0800008, -114.1271321], "osm": {"id": "node/12254026413"}}
REFS = 0                        # committable reference photos in refs/ (none: the photos are view-only)
EXTRA = {"artist": "Katie Ohe", "note": (
    "Looks: waymarking.com wmEKJQ photo (chrome loop, stacked "
    "discs, stone plinth); story: discover.ucalgary.ca/portal/landmarks, news.ucalgary.ca katie-ohe-sculpture-in-motion, "
    "thegauntlet.ca. Real piece is in the ST foyer (OSM node/12254026413); placed outdoors on the lawn 4.5 m W, 2.5 m N "
    "of ST's north entrance (OSM entrance 51.0799779, -114.1270671). Sizes inferred from the photo (bench for scale)")}

# ---------------------------------------------------------------- BUILD ----
HEIGHT = 1.98                   # loop top [inferred: ~2.5 bench backs in the waymarking photo]
SPAN = 0.72
PLINTH = (0.72, 0.14)           # dark stone block: side, height [seen, size inferred]
PLATE = (0.6, 0.03)             # steel plate on the stone [seen]
A, R = 0.10, 0.03               # loop: half width (leg centre lines), tube radius [inferred]
DISC_R, DISC_T, PITCH = 0.12, 0.06, 0.13   # teeth: rounded beads, radius, thickness, spacing per side [inferred]
YAW = 0.0                       # loop plane runs east-west, faces the lawn and the entrance
STONE = (0.42, 0.42, 0.44)      # tint on `concrete`: dark grey granite


def build(B):
    a = math.radians(YAW)
    rot = lambda p: (p[0] * math.cos(a) - p[1] * math.sin(a), p[0] * math.sin(a) + p[1] * math.cos(a), p[2])
    hull(B, box((0, 0, PLINTH[1] / 2), (PLINTH[0],) * 2 + (PLINTH[1],), YAW), "concrete", STONE)
    z = PLINTH[1]
    sink = 0.005                                                 # each part dips into the one below: no glued faces
    hull(B, box((0, 0, z - sink + PLATE[1] / 2), (PLATE[0],) * 2 + (PLATE[1],), YAW), "metal_light", (0.8, 0.8, 0.8))
    z += PLATE[1] - 2 * sink
    zb, zt = 0.30 + R + A, HEIGHT - R - A                       # semicircle centres
    pipe(B, [(0, 0, z), (0, 0, zb - A + 0.01)], R * 0.9, "metal_light", n=6)   # pivot stub into the loop
    # closed loop in the x-z plane, from mid right leg round (both ends straight up, so the rings match and
    # remove_doubles welds the seam)
    pts = [(A, 0, (zb + zt) / 2)]
    pts += [(A * math.cos(t), 0, zt + A * math.sin(t)) for t in np.linspace(0, math.pi, 7)]
    pts += [(-A * math.cos(t), 0, zb - A * math.sin(t)) for t in np.linspace(0, math.pi, 7)]
    pipe(B, [rot(p) for p in pts + [pts[0]]], R, "metal_light", n=6, caps=False)
    for side, off in ((-1, 0.0), (1, PITCH / 2)):               # teeth: the two sides interleave
        for zc in np.arange(zb + 0.02 + off, zt + 0.01, PITCH):
            c = (side * A, 0, zc)
            pts = [p for dz, k in ((-0.5, 0.75), (0, 1), (0.5, 0.75)) for p in ring(c, DISC_R * k, zc + dz * DISC_T, 8, math.pi / 8)]
            hull(B, [rot(p) for p in pts], "metal_light")


CAMERAS = {"front": (((0.0, -3.2, 1.3), (0.0, 0.0, 1.0), 35.0), (480, 720))}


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
