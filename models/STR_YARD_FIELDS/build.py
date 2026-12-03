"""STR_YARD_FIELDS: flat-roofed storage hut with a small red-roofed shed on its north side, in the
trees between Fields 3/4 and Field 2 (Dinosaur Field), west of the Cascade courts (not in OSM).
Hut footprint and roof height from City of Calgary "3D Buildings - Citywide", struct_id 1382800;
the red shed from Esri World Imagery. No street-level photos exist (no Street View, Mapillary or
KartaView coverage here). References in refpack/REFS.md.

Run inside Blender (headless is fine), from any .blend:
    import runpy; ns = runpy.run_path("/abs/models/STR_YARD_FIELDS/build.py"); result = ns["main"]()

Frame: +X east, +Y north, +Z up, metres; origin = vertex-mean centre of the City footprint,
z = 0 = ground there (City ground 1108.76-1108.82 m; viewer terrain 1109.06 m). Walls run 0.5 m
below ground for the terrain.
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
CITY = [(51.0768892532, -114.1382859719), (51.076852486, -114.1382854342), (51.0768158085, -114.1382850395),
        (51.0768164063, -114.1381596036), (51.0768531737, -114.1381599985), (51.0768899409, -114.1381605361)]
LAT0, LON0 = sum(p[0] for p in CITY) / len(CITY), sum(p[1] for p in CITY) / len(CITY)
O = {"centroid_latlon": [round(LAT0, 7), round(LON0, 7)], "osm": None}
REFS = 0                                     # committable photos in refs/ (all view-only)
_R, _RAD = 6371008.8, math.pi / 180
KX, KY = _RAD * _R * math.cos(51.078 * _RAD), _RAD * _R    # viewer projection (model.ts LAT0)
RING = mk.ring([((lon - LON0) * KX, (lat - LAT0) * KY) for lat, lon in CITY])   # ~8.8 x 8.2 m

# ---------------------------------------------------------------- BUILD ----
ROOF = 1112.62 - 1109.06            # City rooftop above the viewer terrain at the origin [city]
ROOF_TINT = (0.58, 0.66, 0.74)      # blue-grey roof [seen, Esri and Google aerials]
WALL_TINT = (0.75, 0.78, 0.8)       # grey metal walls [inferred]
RED = (0.78, 0.3, 0.2)              # red shed roof [seen, Esri]
SHED = (-1.6, 4.4, 6.5, 9.0)        # red shed x0, x1, y0, y1 [seen, Esri, ~1 m]
SHED_EAVE, SHED_RIDGE = 2.2, 2.8    # [inferred]


def build():
    B = mk.Builder()
    mk.extrude(B, RING, [(-0.5, ROOF, "ribbed_metal", WALL_TINT)], roof=None)
    mk.parapet(B, RING, ROOF - 0.2, h=0.2, t=0.15, outer=None, inner="metal_light", cap="metal_light", roof=None)
    B.poly(mk.offset_ring(RING, -0.15), ROOF - 0.2, "neutral", tint=ROOF_TINT)
    x0, x1, y0, y1 = SHED
    mk.extrude(B, mk.rect((x0 + x1) / 2, (y0 + y1) / 2, x1 - x0, y1 - y0), [(-0.5, SHED_EAVE, "cream")], roof=None)
    ym = (y0 + y1) / 2
    for ye, s in ((y0, -1), (y1, 1)):           # gable roof, ridge east-west, 0.2 m overhang
        q = [(x0 - 0.2, ye + 0.2 * s, SHED_EAVE - 0.1), (x1 + 0.2, ye + 0.2 * s, SHED_EAVE - 0.1), (x1 + 0.2, ym, SHED_RIDGE), (x0 - 0.2, ym, SHED_RIDGE)]
        B.face(q, [(0.5, sum(B.strip("neutral")) / 2)] * 4, RED, facing=(0, s, 1))
    for x, s in ((x0, -1), (x1, 1)):            # gable ends
        q = [(x, y0, SHED_EAVE), (x, y1, SHED_EAVE), (x, ym, SHED_RIDGE)]
        B.face(q, B.uv_flat("cream", q), facing=(s, 0, 0))
    return mk.finish(B, CODE)


# ----------------------------------------------------------------- pipeline ----
def main(render=True, max_tris=1500, max_bytes=250_000):
    mk.reset()
    obj = build()
    bud, lods = mt.export(obj, OUT, CODE, max_tris, max_bytes)        # also _md/_lo.glb and <CODE>.blend
    meta = mk.write_meta(OUT, CODE, O, ROOF, bud, REFS, lods=lods,
                         name="Storage hut between the athletic fields", city_struct_id="1382800")
    if render:
        mk.render_setup()
        mk.render(os.path.join(OUT, "renders", "overview.png"), ((-20.0, -22.0, 13.0), (1.0, 2.0, 1.5), 35.0), (960, 640))
    return meta


if __name__ == "__main__":
    main()
