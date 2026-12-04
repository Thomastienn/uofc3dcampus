"""ART_ROCK_DC: the upright painted rock on the lawn north of the Dining Centre patio (node/12259750121).
Purple with a few white faces as seen in Google Street View (May 2026); the paint changes all the time and
the lettering is left off. Same hull-of-rings shape as ART_ROCK_E.

    flatpak run org.blender.Blender -b --factory-startup --python /abs/models/ART_ROCK_DC/build.py

Frame: +X east, +Y north, +Z up, metres; origin = the OSM node. z = 0 is the terrain height, and the lawn
the map draws lies LAWN below it.
"""

import math
import os
import random
import sys

import bmesh

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "_tools"))
import mktiers as mt  # noqa: E402
import modelkit as mk  # noqa: E402

CODE = os.environ.get("MK_CODE") or os.path.basename(HERE)
OUT = os.environ.get("MK_OUT") or HERE
O = {"centroid_latlon": [51.0760746, -114.1341301], "osm": {"id": "node/12259750121"}}
LAWN = -0.95                                    # viewer/src/map/ground/osmGround.ts MAP_KINDS.grass
SIZE = (1.0, 0.85, 0.95)                        # width, depth, height: upright, rounded top [seen, SV; depth inferred]
HEIGHT = SIZE[2]
PAINT = ((0.52, 0.32, 0.64),) * 9 + ((0.92, 0.90, 0.94),)   # purple, a little white lettering paint [seen]


def build(B):
    rnd = random.Random(11)
    bm = bmesh.new()
    for z, k in ((-0.1, 1.0), (0.45, 1.08), (0.8, 0.85), (1.0, 0.45)):      # sunk base, bulge, rounded top
        for i in range(8):
            t = 2 * math.pi * (i + rnd.uniform(-0.25, 0.25)) / 8
            bm.verts.new((SIZE[0] / 2 * k * math.cos(t) * rnd.uniform(0.85, 1.05),
                          SIZE[1] / 2 * k * math.sin(t) * rnd.uniform(0.85, 1.05),
                          LAWN + SIZE[2] * z * (rnd.uniform(0.9, 1.0) if z > 0 else 1)))
    bmesh.ops.convex_hull(bm, input=bm.verts)
    bm.normal_update()
    c = (0, 0, LAWN + 0.45)
    for f in bm.faces:
        pts = [tuple(v.co) for v in f.verts]
        out = tuple(sum(p[i] for p in pts) / len(pts) - c[i] for i in range(3))
        B.face(pts, [(0.5, sum(B.strip("neutral")) / 2)] * len(pts), rnd.choice(PAINT), out)
    bm.free()


def main(render=True, max_tris=500, max_bytes=250_000):
    mk.reset()
    B = mk.Builder()
    build(B)
    obj = mk.finish(B, CODE)
    bud, lods = mt.export(obj, OUT, CODE, max_tris, max_bytes)        # also _md/_lo.glb and <CODE>.blend
    meta = mk.write_meta(OUT, CODE, O, round(LAWN + HEIGHT, 2), bud, 0, lods=lods,
                         name="The Rock (painted, Dining Centre)", note="at the OSM node; shape, size and paint from Google Street View (May 2026)",
                         credit="(c) OpenStreetMap contributors")
    if render:
        obj.location.z = -LAWN                 # onto the render ground (after the export)
        mk.render_setup()
        mk.render(os.path.join(OUT, "renders", "overview.png"), ((-2.6, -1.1, 1.2), (0.0, 0.0, 0.45), 40.0), (640, 440))
    print("MODEL", meta)
    return meta


if __name__ == "__main__":
    main()
