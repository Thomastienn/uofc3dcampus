"""ART_NATURE_MYSTERY: "Nature, an Eternal Mystery", Reinhard Skoracki, 2011: 16 ft bronze of a
standing male figure whose head and torso are hidden by two large dark triangular planes, with a
branch and two green leaves on top; round concrete plinth. South plaza of EEEL
(OSM node/10139147844). References in refpack/REFS.md.

Run inside Blender (headless is fine), from any .blend:
    import runpy; ns = runpy.run_path("/abs/models/ART_NATURE_MYSTERY/build.py"); result = ns["main"]()

Frame: +X east, +Y north, +Z up, metres; z = 0 ground; origin = centroid_latlon below.
"""

import os
import sys

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "_tools"))
import mktiers as mt  # noqa: E402
import modelkit as mk  # noqa: E402
from blobkit import face, hull, pipe, ring  # noqa: E402

CODE = os.environ.get("MK_CODE") or os.path.basename(HERE)
OUT = os.environ.get("MK_OUT") or HERE

O ={"centroid_latlon": [51.0807665, -114.1301634], "osm": {"id": "node/10139147844"}}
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
    mt.stand(obj, mt.LAWN)
    bud, lods = mt.export(obj, OUT, CODE, max_tris, max_bytes)        # also _md/_lo.glb and <CODE>.blend
    meta = mk.write_meta(OUT, CODE, O, HEIGHT, bud, REFS, lods=lods, **EXTRA)
    if render:
        mk.render_setup()[0].location.z = mt.LAWN
        r = max(HEIGHT, SPAN) * 2.2
        mk.render(os.path.join(OUT, "renders", "overview.png"),
                  ((-r * 0.75, -r * 0.95, r * 0.6), (0.0, 0.0, HEIGHT * 0.4), 35.0), (960, 640))
        for name, (cam, size) in CAMERAS.items():
            mk.render(os.path.join(OUT, "renders", f"{name}.png"), cam, size)
    return meta


if __name__ == "__main__":
    main()
