"""STR_SHED_COURTS: long light-roofed storage shed north of the Cascade (outdoor) courts, at the
south edge of Dinosaur Field (not in OSM). Seen only on Esri World Imagery (white roof) and Google
aerial (blue-grey roof); no street-level photos exist (no Street View, Mapillary or KartaView
coverage here). References in refpack/REFS.md.

Run inside Blender (headless is fine), from any .blend:
    import runpy; ns = runpy.run_path("/abs/models/STR_SHED_COURTS/build.py"); result = ns["main"]()

Frame: +X east, +Y north, +Z up, metres; origin = roof centre read off Esri World Imagery,
z = 0 = ground there. Walls run 0.3 m below ground for the terrain.
"""

import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "_tools"))
import mktiers as mt  # noqa: E402
import modelkit as mk  # noqa: E402

CODE = os.environ.get("MK_CODE") or os.path.basename(HERE)
OUT = os.environ.get("MK_OUT") or HERE
LAT0, LON0 = 51.077045, -114.137764
O = {"centroid_latlon": [LAT0, LON0], "osm": None}
REFS = 0                                     # committable photos in refs/ (all view-only)

# ---------------------------------------------------------------- BUILD ----
L, W = 8.3, 3.0         # roof [seen, Esri ~0.5 m]
AXIS = 75.0             # long axis 15 deg east of north, as an angle from +X [seen, Esri]
HEIGHT = 2.6            # container-like shed; Esri shadow ~2.9 m wide [inferred]
WALL = (0.9, 0.9, 0.9)


def build():
    B = mk.Builder()
    ring = mk.rect(0, 0, L, W, AXIS)
    mk.extrude(B, ring, [(-0.3, HEIGHT - 0.15, "ribbed_metal", WALL), (HEIGHT - 0.15, HEIGHT, "metal_light")],
               roof="roof_membrane")
    return mk.finish(B, CODE)


# ----------------------------------------------------------------- pipeline ----
def main(render=True, max_tris=1500, max_bytes=250_000):
    mk.reset()
    obj = build()
    bud, lods = mt.export(obj, OUT, CODE, max_tris, max_bytes)        # also _md/_lo.glb and <CODE>.blend
    meta = mk.write_meta(OUT, CODE, O, HEIGHT, bud, REFS, lods=lods,
                         name="Storage shed north of the Cascade courts")
    if render:
        mk.render_setup()
        mk.render(os.path.join(OUT, "renders", "overview.png"), ((-14.0, -15.0, 9.0), (0.0, 0.0, 1.0), 35.0), (960, 640))
    return meta


if __name__ == "__main__":
    main()
