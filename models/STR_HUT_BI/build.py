"""STR_HUT_BI: fieldstone-clad utility box with a grey metal hood, at the east edge of Lot 21,
north of Biological Sciences (OSM building=service way/1326192791). References in refpack/REFS.md.

Run inside Blender (headless is fine), from any .blend:
    import runpy; ns = runpy.run_path("/abs/models/STR_HUT_BI/build.py"); result = ns["main"]()

Frame: +X east, +Y north, +Z up, metres; origin = vertex-mean centroid of the OSM corners,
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
OSM = [(51.0805221, -114.125829), (51.0805674, -114.1258286), (51.0805672, -114.1257759), (51.0805218, -114.1257764)]
LAT0, LON0 = sum(p[0] for p in OSM) / 4, sum(p[1] for p in OSM) / 4
O = {"centroid_latlon": [round(LAT0, 7), round(LON0, 7)], "osm": {"id": "way/1326192791"}}
REFS = 0                                     # committable photos in refs/ (all view-only)
_R, _RAD = 6371008.8, math.pi / 180
KX, KY = _RAD * _R * math.cos(51.078 * _RAD), _RAD * _R    # viewer projection (model.ts LAT0)
RING = mk.ring([((lon - LON0) * KX, (lat - LAT0) * KY) for lat, lon in OSM])   # 3.7 m E-W x 5.0 m N-S

# ---------------------------------------------------------------- BUILD ----
STONE = (0.78, 0.78, 0.86)      # mixed grey/brown fieldstone [seen]; no stone tile, tinted buff brick stands in
WALL = 1.5                      # stone wall top [seen, gsv bi1: ~1.5 m against the 1 m post]
HOOD = 1.9                      # grey metal hood over the north end [seen]
GREY = (0.62, 0.65, 0.68)


def build():
    B = mk.Builder()
    mk.extrude(B, RING, [(-0.3, WALL, "brick_buff", STONE)], roof=None)
    mk.prism(B, mk.offset_ring(RING, 0.05), WALL, WALL + 0.12, "concrete", top="concrete")    # cap slab [seen]
    ys = [p[1] for p in RING]
    xs = [p[0] for p in RING]
    y1 = max(ys)
    hood = mk.ring([(min(xs) + 0.15, y1 - 1.3), (max(xs) - 0.15, y1 - 1.3), (max(xs) - 0.15, y1 - 0.1), (min(xs) + 0.15, y1 - 0.1)])
    mk.prism(B, hood, WALL + 0.12, HOOD, "metal_light", top="metal_light", tint=GREY)
    return mk.finish(B, CODE)


# ----------------------------------------------------------------- pipeline ----
def main(render=True, max_tris=1500, max_bytes=250_000):
    mk.reset()
    obj = build()
    bud, lods = mt.export(obj, OUT, CODE, max_tris, max_bytes)        # also _md/_lo.glb and <CODE>.blend
    meta = mk.write_meta(OUT, CODE, O, HOOD, bud, REFS, lods=lods,
                         name="Stone utility box north of Biological Sciences")
    if render:
        mk.render_setup()
        mk.render(os.path.join(OUT, "renders", "overview.png"), ((-10.0, -9.0, 5.0), (0.0, 0.0, 0.8), 35.0), (960, 640))
        # Street View pano at 51.0805866, -114.1260212 (Lot 21 east edge), heading 105, fov 60
        loc = ((-114.1260212 - LON0) * KX, (51.0805866 - LAT0) * KY, 2.2)
        tgt = (loc[0] + math.sin(math.radians(105)) * 10, loc[1] + math.cos(math.radians(105)) * 10, 2.2)
        mk.render(os.path.join(OUT, "renders", "view_only", "gsv_w.png"), (loc, tgt, 31.2), (1024, 683))
    return meta


if __name__ == "__main__":
    main()
