"""STR_HUT_ES: steel-framed glass house east of Earth Science, by the service road east of
Mathematical Sciences: OSM building=service way/1326192793 (south part). The north part
(way/1326192792) is an open concrete-walled area on the aerial, not glass, and no photo shows its
walls, so it is not modelled. References in refpack/REFS.md. Recipe: models/_tools/REMODEL.md.

Run inside Blender (headless is fine):
    import runpy; meta = runpy.run_path("/abs/models/STR_HUT_ES/build.py")["main"]()

Frame: +X east, +Y north, +Z up, metres; origin = centre of the 4.5 x 7.9 m footprint,
z = 0 = viewer terrain there (the real floor is 1.6 m lower, see EAVE). The kerb runs 0.3 m below.
"""

import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "_tools"))
import archkit as ak  # noqa: E402
import modelkit as mk  # noqa: E402

CODE = os.environ.get("MK_CODE") or os.path.basename(HERE)
OUT = os.environ.get("MK_OUT") or HERE
# outer corners of OSM way/1326192793
N_LAT, S_LAT = 51.0804087, 51.0803371
W_LON, E_LON = -114.1287377, -114.1286731
LAT0, LON0 = (N_LAT + S_LAT) / 2, (W_LON + E_LON) / 2
O = {"centroid_latlon": [round(LAT0, 7), round(LON0, 7)], "osm": {"id": "way/1326192793"}}
REFS = 0                         # committable photos in refs/ (all view-only)
_R, _RAD = 6371008.8, math.pi / 180
KX, KY = _RAD * _R * math.cos(51.078 * _RAD), _RAD * _R    # viewer projection (model.ts LAT0)
X0, X1 = (W_LON - LON0) * KX, (E_LON - LON0) * KX            # -2.26 .. 2.26
Y0, Y1 = (S_LAT - LAT0) * KY, (N_LAT - LAT0) * KY            # -3.96 .. 3.96
LO_MERGE = {"cf_mullion_silver": "cf_glass_clear"}

# -------------------------------------------------------------------- BUILD ----
KERB = 0.4              # low concrete kerb under the glazing [inferred]
# The glass house stands in a sunken court: real floor 1106.6 m asl (LiDAR DTM), road 1108.3, viewer
# terrain at the origin 1108.2 (z = 0). Glass top 1113.6-1113.8 asl from the LiDAR DSM over the roof
# (6.6-7.4 m above the floor) and Street View (17.6 deg above the horizon at 9.5 m, camera road + 2.5 m).
EAVE = 5.3              # [lidar, seen]
RIDGE = 5.7             # low glass gable along the long axis [inferred: rafters seen, pitch not; DSM max 5.8]
TRANSOM = 2.4           # one transom line [seen, gsv]
BAR = (0.07, 0.1)       # light grey steel frame [seen, aerial and gsv]


def build():
    K = ak.Kit()
    ring = mk.ring([(X0, Y0), (X1, Y0), (X1, Y1), (X0, Y1)])
    ak.prism(K, mk.offset_ring(ring, 0.02), -0.3, KERB, "cf_concrete_grey", "cf_concrete_grey")
    for w in ak.walls(ring):
        ak.curtain(K, w, KERB, EAVE, "cf_glass_clear", "cf_mullion_silver", mullion=1.4, transoms=[TRANSOM], bar=BAR)
    a, b, c, d = ring                           # ring from mk.ring is CCW from the SW corner
    ak.pitched(K, [b, c, d, a], EAVE, RIDGE - EAVE, "cf_glass_skylight", end="cf_glass_clear")
    xm = (X0 + X1) / 2
    for y in [Y0 + (Y1 - Y0) * i / 5 for i in range(6)]:      # rafters over the roof glass
        for xe in (X0, X1):
            K.face("md", "cf_mullion_silver", [(xe, y - 0.04, EAVE + 0.02), (xe, y + 0.04, EAVE + 0.02),
                                               (xm, y + 0.04, RIDGE + 0.02), (xm, y - 0.04, RIDGE + 0.02)], (0, 0, 1))
    return K


# Street View pano 51.0804, -114.12854 (May 2023), heading 270, fov 75; ground + 2.5 m (REMODEL.md)
VIEWS = {"gsv_e": ak.sv_cam((-114.12854 - LON0) * KX, (51.0804 - LAT0) * KY, 2.5, 270, 0, 75, (760, 449))}


def main(render=True):
    return ak.run(build(), CODE, OUT, O, REFS, LO_MERGE, {}, render, views=VIEWS, name="Glass house east of Earth Science",
                  osm_ways={"glass_house": "way/1326192793", "north_part_not_modelled": "way/1326192792"})


if __name__ == "__main__":
    main()
