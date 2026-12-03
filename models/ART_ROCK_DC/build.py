"""ART_ROCK_DC: the upright painted rock on the lawn north of the Dining Centre patio (node/12259750121).
Painted plain purple here; the paint changes all the time and any lettering is left off.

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
import modelkit as mk  # noqa: E402

CODE = os.environ.get("MK_CODE") or os.path.basename(HERE)
OUT = os.environ.get("MK_OUT") or HERE
O = {"centroid_latlon": [51.0760746, -114.1341301], "osm": {"id": "node/12259750121"}}
LAWN = -0.95                                    # viewer/src/map/osmGround.ts MAP_KINDS.grass
HEIGHT = 1.5                                    # about 1.5 x 1.15 x 0.9 m, pointed top (Apple Look Around)
PURPLE = (0.42, 0.20, 0.58)


def build(B):
    rnd = random.Random(11)
    bm = bmesh.new()
    for z, wx, wy, cx in ((-0.12, 0.5, 0.42, 0), (0.35, 0.58, 0.46, 0), (0.95, 0.52, 0.40, 0.02), (1.28, 0.36, 0.28, -0.05)):
        for i in range(7):
            a = 2 * math.pi * (i + rnd.uniform(-0.2, 0.2)) / 7
            bm.verts.new((cx + wx * math.cos(a) * rnd.uniform(0.9, 1.05), wy * math.sin(a) * rnd.uniform(0.9, 1.05),
                          LAWN + z + rnd.uniform(-0.04, 0.04)))
    bm.verts.new((-0.1, 0.03, LAWN + HEIGHT))
    bmesh.ops.convex_hull(bm, input=bm.verts)
    bm.normal_update()
    c = (0, 0, LAWN + 0.6)
    for f in bm.faces:
        pts = [tuple(v.co) for v in f.verts]
        k = rnd.uniform(0.88, 1.1)
        out = tuple(sum(p[i] for p in pts) / len(pts) - c[i] for i in range(3))
        B.face(pts, [(0.5, sum(B.strip("neutral")) / 2)] * len(pts), tuple(min(1, v * k) for v in PURPLE), out)
    bm.free()


def main(render=True, max_tris=500, max_bytes=250_000):
    mk.reset()
    B = mk.Builder()
    build(B)
    obj = mk.finish(B, CODE)
    path = mk.export_glb(obj, os.path.join(OUT, f"{CODE}.glb"))
    meta = mk.write_meta(OUT, CODE, O, round(LAWN + HEIGHT, 2), mk.budget(path, max_tris, max_bytes), 0,
                         name="The Rock (painted, Dining Centre)", note="at the OSM node; shape from Apple Look Around",
                         credit="(c) OpenStreetMap contributors")
    mk.bpy.context.preferences.filepaths.save_version = 0
    mk.bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, f"{CODE}.blend"), compress=True)
    mk.bpy.ops.file.make_paths_relative()
    mk.bpy.ops.wm.save_mainfile(compress=True)
    if render:
        mk.render_setup()
        mk.render(os.path.join(OUT, "renders", "overview.png"), ((-3.4, -1.4, 0.8), (0.0, 0.0, -0.3), 40.0), (640, 440))
    print("MODEL", meta)
    return meta


if __name__ == "__main__":
    main()
