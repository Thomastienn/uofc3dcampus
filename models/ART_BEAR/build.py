"""ART_BEAR: "Bear", Brian Cooley: an 11 ft (3.35 m) black bear standing upright on a rock slab, in a
small grove just outside the west entrance of the Taylor Family Digital Library
(OSM node/12232405960, tagged only artwork_type=sculpture; identified from its position at the TFDL
west face and the everydaytourist.ca description). References in refpack/REFS.md.

Run inside Blender (headless is fine), from any .blend:
    import runpy; ns = runpy.run_path("/abs/models/ART_BEAR/build.py"); result = ns["main"]()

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


O = {"centroid_latlon": [51.0772268, -114.1306174], "osm": {"id": "node/12232405960"}}
REFS = 0                        # committable reference photos in refs/ (all photos are view-only)
EXTRA = {"name": "Bear", "artist": "Brian Cooley"}

# ---------------------------------------------------------------- BUILD ----
BLACK = (0.65, 0.65, 0.65)      # sRGB tint on `grey_dark` (52, 56, 62): black etched bronze [seen]
SLAB = (0.85, 0.85, 0.85)       # sRGB tint on `concrete`: grey rock slab [seen]
HEIGHT = 3.35                   # 11 ft incl. the slab [seen, everydaytourist; ref bear]
SPAN = 1.8
BASE = 0.2                      # rock slab [seen]
FACING = 180.0                  # faces west, out of the grove towards the walk [inferred]


def P(f, l, z):
    """(forward, left, z) -> model."""
    a = math.radians(FACING)
    return (f * math.cos(a) - l * math.sin(a), f * math.sin(a) + l * math.cos(a), z)


TRIS = {"hi": 4000, "md": 2000, "lo": 700}


def bear_balls():
    """Metaball bear in (forward, left, z): upright, forepaws hanging in front [seen]."""
    balls = []
    for s in (-1, 1):
        balls += bk.tube([(0.15, s * 0.24, 0.3, 0.13), (-0.02, s * 0.25, 0.7, 0.17), (-0.05, s * 0.23, 1.25, 0.22)])  # legs
        balls += bk.tube([(0.0, s * 0.36, 2.45, 0.15), (0.24, s * 0.32, 2.05, 0.12), (0.33, s * 0.19, 1.72, 0.11)])  # arms
        balls += bk.tube([(-0.05, s * 0.12, 1.2, 0.34), (0.0, s * 0.12, 1.8, 0.39), (0.0, s * 0.11, 2.4, 0.32),
                          (-0.02, s * 0.07, 2.75, 0.22)])                                                      # torso
        balls += bk.ball((0.02, s * 0.15, 3.24), 0.06)                                                        # ears
    balls += bk.ball((0.08, 0.0, 3.02), 0.22)                                                                 # head
    balls += bk.tube([(0.2, 0.0, 3.0, 0.12), (0.4, 0.0, 2.97, 0.07)])                                         # snout
    return balls


def build(B, tier):
    random.seed(4)
    slab = [P(0.9 * math.cos(a) + random.uniform(-0.1, 0.1), 0.7 * math.sin(a), z)
            for a in np.linspace(0, 2 * math.pi, 7, endpoint=False) for z in (0, BASE)]
    hull(B, slab, "concrete", SLAB)
    v, f = bk.blob(bear_balls(), TRIS[tier])
    bk.add(B, v, f, lambda c, n: BLACK, "grey_dark", xform=lambda p: P(*p))


CAMERAS = {"walk_w": (((-6.0, -1.5, 1.6), (0.0, 0.0, 1.8), 35.0), (640, 960))}


# ----------------------------------------------------------------- pipeline ----
def main(render=True, max_tris=5000, max_bytes=300_000):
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
