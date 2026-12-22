"""STR_SOLAR_LOT_NW: white portable trailer with a solar array on the east part of its roof, at
the north edge of the parking lot north of CCIT, west of Electrical Switch Station #2 (not in
OSM). References in refpack/REFS.md.

Run inside Blender (headless is fine), from any .blend:
    import runpy; ns = runpy.run_path("/abs/models/STR_SOLAR_LOT_NW/build.py"); result = ns["main"]()

Frame: +X east, +Y north, +Z up, metres; origin = centre of the trailer roof read off Esri World
Imagery, z = 0 = ground there. The skirt runs 0.7 m below ground for the terrain.
"""

import math
import os
import sys

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "_tools"))
import mktiers as mt  # noqa: E402
import modelkit as mk  # noqa: E402

CODE = os.environ.get("MK_CODE") or os.path.basename(HERE)
OUT = os.environ.get("MK_OUT") or HERE
LAT0, LON0 = 51.080969, -114.134993     # Esri: array centre 51.080969, -114.134937, shifted 3.9 m west
O = {"centroid_latlon": [LAT0, LON0], "osm": None}
REFS = 0                                     # committable photos in refs/ (all view-only)
_R, _RAD = 6371008.8, math.pi / 180
KX, KY = _RAD * _R * math.cos(51.078 * _RAD), _RAD * _R    # viewer projection (model.ts LAT0)

# ---------------------------------------------------------------- BUILD ----
L, W = 19.7, 4.3        # trailer roof, long axis east-west [seen, Esri: 7.8 m dark roof + 11.9 m of panels]
X_PV = L / 2 - 11.9     # west edge of the array
SKIRT = 0.5             # dark skirting under the body [seen, gsv]
BODY = 2.9              # eave of the white body [seen, gsv: ~3.5 m to the top of the panels from 25 m]
PV_S, PV_N = 3.05, 3.45 # array edge heights, tilted to the south [inferred]
WHITE = (0.95, 0.95, 0.95)


def tface(B, pts, tile, tint=(1, 1, 1), facing=None):
    """Planar polygon on a stretchable tile: U at real scale along the first edge, V across."""
    T = mk.TRIM["tiles"][tile]
    b, t = B.strip(tile)
    P = np.array(pts, float)
    u = (P[1] - P[0]) / np.linalg.norm(P[1] - P[0])
    nrm = np.cross(P[1] - P[0], P[2] - P[0])
    w = np.cross(nrm / np.linalg.norm(nrm), u)
    us = P @ u / T["width_m"]
    us -= math.floor(us.min())
    ws = P @ w
    fr = (ws - ws.min()) / (np.ptp(ws) or 1)
    B.face([tuple(map(float, p)) for p in pts], [(float(a), b + float(k) * (t - b)) for a, k in zip(us, fr)], tint, facing)


def build():
    B = mk.Builder()
    body = mk.rect(0, 0, L, W)
    mk.extrude(B, mk.ring(mk.offset_ring(body, -0.15)), [(-0.7, SKIRT, "grey_dark")], roof=None)
    mk.extrude(B, body, [(SKIRT, BODY - 0.25, "ribbed_metal", WHITE), (BODY - 0.25, BODY, "dark_band")], roof="grey_dark")
    # solar array: one tilted plane of 2 rows of panels on a low rack [seen, Esri: 12 x 4 panel grid]
    x0, x1, y0, y1 = X_PV + 0.2, L / 2 - 0.2, -W / 2 + 0.2, W / 2 - 0.2
    tface(B, [(x0, y0, PV_S), (x1, y0, PV_S), (x1, y1, PV_N), (x0, y1, PV_N)], "glass_blue", (0.35, 0.37, 0.42), facing=(0, -0.3, 1))
    for x in (x0, x1):          # rack end frames
        q = [(x, y0, BODY), (x, y1, BODY), (x, y1, PV_N), (x, y0, PV_S)]
        B.face(q, B.uv_flat("metal_light", q), facing=(1 if x == x1 else -1, 0, 0))
    q = [(x0, y1, BODY), (x1, y1, BODY), (x1, y1, PV_N), (x0, y1, PV_N)]
    B.face(q, B.uv_flat("metal_light", q), facing=(0, 1, 0))
    # entry landing and steps at the west end [seen, gsv: stair with a rail]
    mk.prism(B, mk.rect(-L / 2 - 0.8, -0.8, 1.6, 1.6), -0.7, SKIRT + 0.3, "concrete", top="grey_mid")
    return mk.finish(B, CODE)


# ----------------------------------------------------------------- pipeline ----
def main(render=True, max_tris=1500, max_bytes=250_000):
    mk.reset()
    obj = build()
    bud, lods = mt.export(obj, OUT, CODE, max_tris, max_bytes)        # also _md/_lo.glb and <CODE>.blend
    meta = mk.write_meta(OUT, CODE, O, PV_N, bud, REFS, lods=lods,
                         name="Solar-roofed trailer north of CCIT")
    if render:
        mk.render_setup()
        mk.render(os.path.join(OUT, "renders", "overview.png"), ((-24.0, -26.0, 14.0), (0.0, 0.0, 1.5), 35.0), (960, 640))
        # UC Geospatial photo sphere at 51.0808484, -114.1352756 (lot, south-west), heading 58, fov 75
        loc = ((-114.1352756 - LON0) * KX, (51.0808484 - LAT0) * KY, 2.0)
        tgt = (loc[0] + math.sin(math.radians(58.3)) * 10, loc[1] + math.cos(math.radians(58.3)) * 10, 2.0)
        mk.render(os.path.join(OUT, "renders", "view_only", "gsv_sw2.png"), (loc, tgt, 23.5), (1280, 660))
    return meta


if __name__ == "__main__":
    main()
