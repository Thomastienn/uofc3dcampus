"""STR_GENERATOR_HP: University of Calgary diesel standby generator in its walk-in enclosure, on a
concrete pad beside the Yamnuska Hall parking lot (OSM power=generator way/1323883975).
References in refpack/REFS.md.

Run inside Blender (headless is fine), from any .blend:
    import runpy; ns = runpy.run_path("/abs/models/STR_GENERATOR_HP/build.py"); result = ns["main"]()

Frame: +X east, +Y north, +Z up, metres; origin = vertex-mean centroid of the OSM way,
z = 0 = ground there. The pad runs 0.3 m below ground for the terrain.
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
OSM = [(51.0751721, -114.1366564), (51.0751719, -114.1366874), (51.0751245, -114.1366865), (51.0751247, -114.1366555)]
LAT0, LON0 = sum(p[0] for p in OSM) / 4, sum(p[1] for p in OSM) / 4
O = {"centroid_latlon": [round(LAT0, 7), round(LON0, 7)], "osm": {"id": "way/1323883975"}}
REFS = 0                                     # committable photos in refs/ (all view-only)
_R, _RAD = 6371008.8, math.pi / 180
KX, KY = _RAD * _R * math.cos(51.078 * _RAD), _RAD * _R    # viewer projection (model.ts LAT0)
RING = mk.ring([((lon - LON0) * KX, (lat - LAT0) * KY) for lat, lon in OSM])   # 2.2 m E-W x 5.3 m N-S

# ---------------------------------------------------------------- BUILD ----
BEIGE = (0.93, 0.88, 0.76)      # tan smooth enclosure panels [seen, gsv]; no smooth-metal tile, stucco stands in
PAD = 0.15                      # concrete pad top [seen]
SKID = 0.45                     # dark base frame under the enclosure [seen]
HEIGHT = 2.6                    # enclosure roof (~2x the waste bin beside it) [seen, gsv]


def build():
    B = mk.Builder()
    mk.prism(B, mk.offset_ring(RING, 0.2), -0.3, PAD, "concrete", top="concrete")
    mk.prism(B, mk.offset_ring(RING, -0.1), PAD, SKID, "grey_dark", top=None)
    mk.extrude(B, RING, [(SKID, HEIGHT, "stucco", BEIGE)], roof="metal_light")
    for W in mk.walls(B, RING):
        if W.d[0] < -0.9:           # north end: radiator louvres [seen, gsv: dark panel at the top right]
            W.quad(0.2, W.L - 0.2, 1.1, HEIGHT - 0.15, "louvre_mech", off=0.02, fit=True)
        elif W.d[1] > 0.9:          # east side: intake louvre near the north end [seen]
            W.quad(W.L - 1.6, W.L - 0.3, 1.5, HEIGHT - 0.15, "louvre_mech", off=0.02, fit=True)
    # exhaust silencer stack on the roof [inferred]
    mk.prism(B, mk.rect(0.3, -1.4, 0.35, 0.35), HEIGHT, HEIGHT + 0.6, "grey_dark", top="grey_dark")
    return mk.finish(B, CODE)


# ----------------------------------------------------------------- pipeline ----
def main(render=True, max_tris=1500, max_bytes=250_000):
    mk.reset()
    obj = build()
    bud, lods = mt.export(obj, OUT, CODE, max_tris, max_bytes)        # also _md/_lo.glb and <CODE>.blend
    meta = mk.write_meta(OUT, CODE, O, HEIGHT + 0.6, bud, REFS, lods=lods,
                         name="Diesel standby generator (Yamnuska Hall lot)", operator="University of Calgary")
    if render:
        mk.render_setup()
        mk.render(os.path.join(OUT, "renders", "overview.png"), ((9.0, -8.0, 5.0), (0.0, 0.0, 1.2), 35.0), (960, 640))
        # Street View pano at 51.0751609, -114.1364831 (13 m east), heading 265, fov 50
        loc = ((-114.1364831 - LON0) * KX, (51.0751609 - LAT0) * KY, 2.2)
        tgt = (loc[0] + math.sin(math.radians(265)) * 10, loc[1] + math.cos(math.radians(265)) * 10, 2.2)
        mk.render(os.path.join(OUT, "renders", "view_only", "gsv_e.png"), (loc, tgt, 38.6), (1024, 683))
    return meta


if __name__ == "__main__":
    main()
