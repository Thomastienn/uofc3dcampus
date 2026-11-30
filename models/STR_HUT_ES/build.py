"""STR_HUT_ES: steel-framed glass house 4.5 m east of Earth Science (OSM), by the service
road east of Mathematical Sciences (OSM building=service way/1326192792 north part and
way/1326192793 south part). References in refpack/REFS.md.

Run inside Blender (headless is fine), from any .blend:
    import runpy; ns = runpy.run_path("/abs/models/STR_HUT_ES/build.py"); result = ns["main"]()

Frame: +X east, +Y north, +Z up, metres; origin = centre of the combined 4.5 x 13.9 m footprint,
z = 0 = ground there. Walls run 0.3 m below ground for the terrain.
"""

import math
import os
import sys

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "_tools"))
import modelkit as mk  # noqa: E402

CODE = os.environ.get("MK_CODE") or os.path.basename(HERE)
OUT = os.environ.get("MK_OUT") or HERE
# outer corners of the two OSM ways (they share the edge at lat 51.0804087)
N_LAT, S_LAT, MID_LAT = 51.0804618, 51.0803371, 51.0804087
W_LON, E_LON = -114.1287377, -114.1286731
LAT0, LON0 = (N_LAT + S_LAT) / 2, (W_LON + E_LON) / 2
O = {"centroid_latlon": [round(LAT0, 7), round(LON0, 7)], "osm": {"id": "way/1326192792"}}
REFS = 0                                     # committable photos in refs/ (all view-only)
_R, _RAD = 6371008.8, math.pi / 180
KX, KY = _RAD * _R * math.cos(51.078 * _RAD), _RAD * _R    # viewer projection (model.ts LAT0)
X0, X1 = (W_LON - LON0) * KX, (E_LON - LON0) * KX            # -2.26 .. 2.26
Y0, Y1, YM = (S_LAT - LAT0) * KY, (N_LAT - LAT0) * KY, (MID_LAT - LAT0) * KY

# ---------------------------------------------------------------- BUILD ----
KERB = 0.4              # low concrete kerb under the glazing [inferred]
EAVE = 4.4              # glazing top: 20.7 deg above the horizon from 7 m (gsv fov 70) with a 2.5 m camera [seen, approx]
RIDGE = 4.9             # low gable along the long axis [inferred: rafters seen, pitch not]
GLASS = (0.9, 0.93, 0.95)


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
    ring = mk.ring([(X0, Y0), (X1, Y0), (X1, Y1), (X0, Y1)])
    mk.extrude(B, ring, [(-0.3, KERB, "concrete"), (KERB, EAVE, "glass_pale", GLASS)], roof=None)
    xm = (X0 + X1) / 2
    for xe, s in ((X1, 1), (X0, -1)):           # roof slopes, glass on the same grid
        q = [(xe, Y0, EAVE), (xe, Y1, EAVE), (xm, Y1, RIDGE), (xm, Y0, RIDGE)]
        tface(B, q if s > 0 else q[::-1], "glass_pale", GLASS, facing=(s, 0, 1))
    for y, s in ((Y0, -1), (Y1, 1)):            # gable triangles
        tface(B, [(X0, y, EAVE), (X1, y, EAVE), (xm, y, RIDGE)], "glass_pale", GLASS, facing=(0, s, 0))
    # steel frame line where the two OSM parts meet [seen: frame bays]
    W = mk.Wall(B, (X1, Y0), (X1, Y1))
    W.box(YM - Y0 - 0.08, YM - Y0 + 0.08, KERB, EAVE, 0.0, 0.08, "grey_dark")
    return mk.finish(B, CODE)


# ----------------------------------------------------------------- pipeline ----
def main(render=True, max_tris=1500, max_bytes=250_000):
    mk.reset()
    obj = build()
    path = mk.export_glb(obj, os.path.join(OUT, f"{CODE}.glb"))
    meta = mk.write_meta(OUT, CODE, O, RIDGE, mk.budget(path, max_tris, max_bytes), REFS,
                         name="Glass house east of Earth Science",
                         osm_ways={"north_part": "way/1326192792", "south_part": "way/1326192793"})
    if render:
        mk.render_setup()
        mk.render(os.path.join(OUT, "renders", "overview.png"), ((16.0, -14.0, 9.0), (0.0, 0.0, 1.8), 35.0), (960, 640))
        # Street View pano at 51.0804007, -114.1285725 (service road, 10 m east), heading 270, fov 100, pitch 15
        loc = ((-114.1285725 - LON0) * KX, (51.0804007 - LAT0) * KY, 2.2)
        tgt = (loc[0] - 10, loc[1], 2.2 + 10 * math.tan(math.radians(15)))
        mk.render(os.path.join(OUT, "renders", "view_only", "gsv_e.png"), (loc, tgt, 15.1), (1024, 683))
    return meta


if __name__ == "__main__":
    main()
