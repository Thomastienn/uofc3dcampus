"""BR_AB_CHE: Art Building (parkade N tip) - Craigie Hall E bridge, S half (OSM way/1323994778, building=bridge),
archkit tiers. References in refpack/REFS.md; frame and helpers in models/_tools/bridgekit.py.

Run inside Blender (headless is fine):
    import runpy; meta = runpy.run_path("/abs/models/BR_AB_CHE/build.py")["main"]()
"""

import math
import os
import runpy
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "_tools"))
import archkit as ak  # noqa: E402
import bridgekit as bk  # noqa: E402
import modelkit as mk  # noqa: E402

CODE = os.environ.get("MK_CODE") or os.path.basename(HERE)
OUT = os.environ.get("MK_OUT") or HERE
F = bk.Frame(HERE, 1323994778)
CHE = runpy.run_path(os.path.join(HERE, "..", "CHE", "build.py"))
LO_MERGE = {**CHE["LO_MERGE"], "cf_concrete_grey": "cf_stucco", "cf_mullion_bronze": "cf_glass_clear",
            "cf_metal_dark": "cf_glass_clear"}

# ------------------------------------------------------------- BUILD ----
NAME = "Art Building - Craigie Hall E bridge"
JOINS = {"CHE": "02 (OSM level=1)", "AB": "N tip of the parkade"}
# CHE models the N half (models/CHE/build.py BRIDGE, CHE frame) and ends on a skewed cut A-B.
# This is the S half: from that cut along both long edges to the OSM end nodes shared with the Art
# Parkade (nodes 16, 17, 18, 0), moved 0.45 m on along the axis: AB.glb's N face is 0.3 m past them.
A, Bc = F.nb("CHE", 6.67, -38.56), F.nb("CHE", 0.58, -40.49)
_e = {k: F.pts[k] for k in (0, 2, 16, 17, 18)}
_d = (_e[0][0] - _e[2][0], _e[0][1] - _e[2][1])     # W edge, towards AB
AX = (_d[0] / math.hypot(*_d), _d[1] / math.hypot(*_d))
E0, E18, E17, E16 = ((_e[k][0] + AX[0] * 0.45, _e[k][1] + AX[1] * 0.45) for k in (0, 18, 17, 16))
# Levels and parts as CHE's half (soffit, glass sill, head, roof) [CHE: lidar, seen sv6]. SV May 2014 from
# University Way: one clear span over the road, no piers [seen]; band : glazing : fascia 57 : 87 : 47 px.
Z = tuple(F.nbz("CHE", CHE[k]) for k in ("Z_BR0", "Z_BRG0", "Z_BRG1", "Z_BR1"))
# Colours [seen sv Jul 2026, sv_E_zoom/sv_W_zoom]: band taupe-grey, fascia dark brown-grey, mullions dark grey.
# CHE's half (cream/black) differs; its colours are CHE's to fix. Truss diagonals behind glass and the ~3 slim
# columns under the span at the road edge are [inferred] to belong to CHE's N part; no door on this half [seen sv Jul 2026].
MATS = {"band": "cf_concrete_grey", "glass": "cf_glass_clear", "frame": "cf_metal_dark",
        "fascia": "cf_mullion_bronze", "roof": "cf_roof_gravel", "soffit": "cf_ribbed_dark"}


def build():
    K = ak.Kit()
    # E17-E16 stays shut: its last 0.15 m at E16 is 0.14 m outside AB's side face (would show a slit)
    bk.pedway(K, mk.ring([Bc, E0, E18, E17, E16, A]), [(A, Bc), (E0, E18), (E18, E17)], Z, MATS, mullion=1.5)
    return K


# ----------------------------------------------------------- cameras ----
OVERVIEW = ((-42.0, -30.0, 16.0), (0.0, -10.0, 0.0), 35.0)
_PANO = F.osm(51.0759678, -114.1304697)
CAMERAS = {"sv_w": ak.sv_cam(*_PANO, F.ground(*_PANO) + 2.5, 80, 8, 35, (800, 560))}    # sv_w view only


def main(render=True):
    return bk.run(build(), F, CODE, OUT, LO_MERGE, ("CHE", "AB"), OVERVIEW, CAMERAS, render, name=NAME,
                  joins=JOINS, levels={"soffit_z": round(Z[0], 2), "deck_z": round(F.floor("CHE/F02"), 2),
                                       "roof_z": round(Z[3], 2), "viewer_ground_y_at_origin": round(F.G0, 2)})


if __name__ == "__main__":
    main()
