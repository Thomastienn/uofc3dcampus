"""BR_BI_ST: Science Theatres - Biological Sciences pedway 103Z (OSM way/35961877, building=bridge), archkit tiers.
References in refpack/REFS.md; frame and helpers in models/_tools/bridgekit.py.

Run inside Blender (headless is fine):
    import runpy; meta = runpy.run_path("/abs/models/BR_BI_ST/build.py")["main"]()
"""

import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "_tools"))
import archkit as ak  # noqa: E402
import bridgekit as bk  # noqa: E402
import modelkit as mk  # noqa: E402

CODE = os.environ.get("MK_CODE") or os.path.basename(HERE)
OUT = os.environ.get("MK_OUT") or HERE
F = bk.Frame(HERE, 35961877)
LO_MERGE = {"cf_roof_gravel": "cf_concrete_grey", "cf_mullion_black": "cf_trim_dark"}

# ------------------------------------------------------------- BUILD ----
NAME = "Science Theatres - Biological Sciences pedway"
JOINS = {"BI": "01", "ST": "01 (corridor 103Z; ST F01 is 0.7 m higher in the viewer, step hidden in ST)"}
# OSM ring: ST end (W, nodes 0/6/5), bend (1/4), BI end (ENE, 2/3). Both OSM ends lie on the neighbour
# walls, so each end runs 0.15 m on.
ST_N, BEND_N, BI_N, BI_S, BEND_S, ST_S = F.pts[:6]
INTO = 0.15
DECK = F.floor("BI/F01")        # UCalgary detour notice: pedway 103Z, BI floor 01 [web]
# Deck-relative levels, band : glazing : fascia read off SV May 2023 (27 : 85 : 20 px, glazing ~2.6 m):
# soffit, top of the light concrete deck band, glazing head, roof.
Z = (-0.5, 0.33, 2.93, 3.55)
MATS = {"band": "cf_concrete_grey", "glass": "cf_glass_dark", "frame": "cf_mullion_black",
        "fascia": "cf_trim_dark", "roof": "cf_roof_gravel", "soffit": "cf_concrete_grey"}
# Concrete columns, a pair across the deck at the bend and one ~18.5 m on along the S face [seen SV May 2023,
# located by rays from the pano]. Further columns toward BI are not seen: left out.
POSTS = [(-5.6, -9.0), (-6.2, -4.8), (10.2, 0.0), (8.0, 3.4)]
AXIS_DEG = 29.5                 # long leg bearing (x axis) for the column faces


def build():
    K = ak.Kit()
    sn, ss = bk.push(ST_N, BEND_N, INTO), bk.push(ST_S, BEND_S, INTO)
    bn, bs = bk.push(BI_N, BEND_N, INTO), bk.push(BI_S, BEND_S, INTO)
    bk.pedway(K, mk.ring([sn, BEND_N, bn, bs, BEND_S, ss]), [(sn, ss), (bn, bs)], Z, MATS, mullion=2.0)
    bk.tilt(K, sn, DECK, bn, DECK)
    clear = [bk.post(F, K, c, 0.6, DECK + Z[0], "cf_concrete_grey", AXIS_DEG) for c in POSTS]
    print("BR_BI_ST clear heights under the soffit at the posts:", clear)
    return K


# ----------------------------------------------------------- cameras ----
OVERVIEW = ((22.0, -38.0, 14.0), (2.0, 0.0, DECK), 30.0)
SV = (800, 450)
_PANO = F.osm(51.07932, -114.12644)
CAMERAS = {"sv_s": ak.sv_cam(*_PANO, F.ground(*_PANO) + 2.5, 330, 0, 75, SV)}  # view only


def main(render=True):
    return bk.run(build(), F, CODE, OUT, LO_MERGE, ("ST", "BI"), OVERVIEW, CAMERAS, render, name=NAME,
                  joins=JOINS, levels={"soffit_z": round(DECK + Z[0], 2), "deck_z": round(DECK, 2),
                                       "roof_z": round(DECK + Z[3], 2), "viewer_ground_y_at_origin": round(F.G0, 2)})


if __name__ == "__main__":
    main()
