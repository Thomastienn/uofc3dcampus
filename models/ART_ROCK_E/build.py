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
from blobkit import face  # noqa: E402

CODE = os.environ.get("MK_CODE") or os.path.basename(HERE)
OUT = os.environ.get("MK_OUT") or HERE

O ={"centroid_latlon": [51.0784161, -114.128438], "osm": {"id": "node/13137113868"}}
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
