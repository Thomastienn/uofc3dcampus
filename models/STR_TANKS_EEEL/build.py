"""STR_TANKS_EEEL: three louvred air-intake towers on the berm north of EEEL (not in OSM).
References in refpack/REFS.md.

Run inside Blender (headless is fine), from any .blend:
    import runpy; ns = runpy.run_path("/abs/models/STR_TANKS_EEEL/build.py"); result = ns["main"]()

Frame: +X east, +Y north, +Z up, metres; origin = centre of the middle tower (Esri aerial),
z = 0 = ground there. Towers stand on a slab that runs 0.8 m below ground for the terrain.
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
LAT0, LON0 = 51.081293, -114.12891          # middle tower, read off Esri World Imagery
O = {"centroid_latlon": [LAT0, LON0], "osm": None}
REFS = 0                                     # committable photos in refs/ (all view-only)
_R, _RAD = 6371008.8, math.pi / 180
KX, KY = _RAD * _R * math.cos(51.078 * _RAD), _RAD * _R    # viewer projection (model.ts LAT0)

# ---------------------------------------------------------------- BUILD ----
R = 1.3                 # tower radius: 2.6 m diameter [seen, Esri top view]
PITCH = 2.8             # centre spacing along the north-south line [seen, Esri]
Z_SOLID = 1.7           # plain lower drum [seen, gsv: ~40 % of the height]
Z_LOUV = 3.9            # top of the louvred drum [seen, gsv: height ~1.5 x diameter]
Z_CAP = 4.2             # apex of the shallow conical cap [seen, gsv]
BASE = -0.8
N = 16                  # sides per tower


def tower(B, cx, cy):
    ring = [(cx + R * math.cos(2 * math.pi * k / N), cy + R * math.sin(2 * math.pi * k / N)) for k in range(N)]
    mk.extrude(B, ring, [(BASE, Z_SOLID, "metal_light", (0.92, 0.92, 0.92)), (Z_SOLID, Z_LOUV, "louvres")], roof=None)
    for a, b in zip(ring, ring[1:] + ring[:1]):
        pts = [(*a, Z_LOUV), (*b, Z_LOUV), (cx, cy, Z_CAP)]
        B.face(pts, B.uv_flat("metal_light", pts), facing=(0, 0, 1))


def build():
    B = mk.Builder()
    for k in (-1, 0, 1):
        tower(B, 0.0, k * PITCH)
    return mk.finish(B, CODE)


# ----------------------------------------------------------------- pipeline ----
def main(render=True, max_tris=1500, max_bytes=250_000):
    mk.reset()
    obj = build()
    bud, lods = mt.export(obj, OUT, CODE, max_tris, max_bytes)        # also _md/_lo.glb and <CODE>.blend
    meta = mk.write_meta(OUT, CODE, O, Z_CAP, bud, REFS, lods=lods,
                         name="Air-intake towers north of EEEL", source="Esri World Imagery and Google Street View (view-only)")
    if render:
        mk.render_setup()
        mk.render(os.path.join(OUT, "renders", "overview.png"), ((-16.0, 14.0, 7.0), (0.0, 0.0, 2.0), 35.0), (960, 640))
        # Street View pano at 51.0814983, -114.1292389 (path north-west), heading 135, fov 60
        loc = ((-114.1292389 - LON0) * KX, (51.0814983 - LAT0) * KY, 1.0)
        tgt = (loc[0] + math.sin(math.radians(135)) * 10, loc[1] + math.cos(math.radians(135)) * 10, 1.0)
        mk.render(os.path.join(OUT, "renders", "view_only", "gsv_nw.png"), (loc, tgt, 31.2), (1024, 683))
    return meta


if __name__ == "__main__":
    main()
