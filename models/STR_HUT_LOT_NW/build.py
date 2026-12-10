"""STR_HUT_LOT_NW: Electrical Switch Station #2 (Google Maps name), a flat-roofed panel-clad
utility box at the north edge of the parking lot north of CCIT (not in OSM). Footprint and roof
height from City of Calgary "3D Buildings - Citywide", struct_id 1382411. References in
refpack/REFS.md.

Run inside Blender (headless is fine), from any .blend:
    import runpy; ns = runpy.run_path("/abs/models/STR_HUT_LOT_NW/build.py"); result = ns["main"]()

Frame: +X east, +Y north, +Z up, metres; origin = vertex-mean centre of the City footprint,
z = 0 = the viewer's ground there (NRCan DTM via data/terrain.json, 1112.51 m). The City data
puts the ground at 1110.87-1112.75 m (it slopes down to the lot) and the roof at 1116.18 m,
so the walls run down to z = -1.8 and the parapet top is at z = 3.67.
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
CITY = [(51.0809824848, -114.1347029709), (51.0809637865, -114.1347027739), (51.0809630778, -114.1345375047),
        (51.0810704159, -114.1345363889), (51.0810694152, -114.1347027952)]
LAT0, LON0 = sum(p[0] for p in CITY) / len(CITY), sum(p[1] for p in CITY) / len(CITY)
O = {"centroid_latlon": [round(LAT0, 7), round(LON0, 7)], "osm": None}
REFS = 0                                     # committable photos in refs/ (all view-only)
_R, _RAD = 6371008.8, math.pi / 180
KX, KY = _RAD * _R * math.cos(51.078 * _RAD), _RAD * _R    # viewer projection (model.ts LAT0)
RING = mk.ring([((lon - LON0) * KX, (lat - LAT0) * KY) for lat, lon in CITY])   # ~11.7 x 11.9 m

# ---------------------------------------------------------------- BUILD ----
GROUND_VIEWER = 1112.32         # terrain.json at the origin (m above sea level)
TOP = 1116.18 - GROUND_VIEWER   # City rooftop elevation = parapet top [city]
BASE = 1110.87 - GROUND_VIEWER - 0.1    # lowest City ground, a little below
PANEL = (0.86, 0.87, 0.88)      # light grey metal panels on a grid [seen, gsv]


def build():
    B = mk.Builder()
    mk.extrude(B, RING, [(BASE, TOP - 0.3, "panel_white", PANEL)], roof=None)
    mk.parapet(B, RING, TOP - 0.3, h=0.3, t=0.25, outer="metal_light", inner="metal_light", cap="metal_light",
               roof="roof_membrane")
    return mk.finish(B, CODE)


# ----------------------------------------------------------------- pipeline ----
def main(render=True, max_tris=1500, max_bytes=250_000):
    mk.reset()
    obj = build()
    bud, lods = mt.export(obj, OUT, CODE, max_tris, max_bytes)        # also _md/_lo.glb and <CODE>.blend
    meta = mk.write_meta(OUT, CODE, O, TOP, bud, REFS, lods=lods,
                         name="Electrical Switch Station #2", city_struct_id="1382411")
    if render:
        mk.render_setup()
        mk.render(os.path.join(OUT, "renders", "overview.png"), ((-26.0, -24.0, 14.0), (0.0, 0.0, 1.5), 35.0), (960, 640))
        # Street View pano at 51.0814302, -114.1346676 (32 Ave NW, 47 m north), heading 191, fov 60
        loc = ((-114.1346676 - LON0) * KX, (51.0814302 - LAT0) * KY, 1.0)
        tgt = (loc[0] + math.sin(math.radians(191)) * 10, loc[1] + math.cos(math.radians(191)) * 10, 1.0)
        mk.render(os.path.join(OUT, "renders", "view_only", "gsv_n.png"), (loc, tgt, 31.2), (1024, 683))
    return meta


if __name__ == "__main__":
    main()
