"""BR_ES_MS: Earth Sciences - Mathematical Sciences link (OSM way/4973044, building=bridge), archkit tiers.
References in refpack/REFS.md; frame and helpers in models/_tools/bridgekit.py.

Run inside Blender (headless is fine):
    import runpy; meta = runpy.run_path("/abs/models/BR_ES_MS/build.py")["main"]()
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
F = bk.Frame(HERE, 4973044)
LO_MERGE = {"cf_roof_white": "cf_concrete_grey", "cf_mullion_black": "cf_trim_dark"}

# ------------------------------------------------------------- BUILD ----
NAME = "Earth Sciences - Mathematical Sciences link"
JOINS = {"ES": "01", "MS": "01"}
# Whole link (MS no longer models its E half, which stood on the ground over the lane): MS frame y 8.7..13.8
# (OSM 5.3 m wide), from 0.1 m inside the ES podium E wall (MS frame x -63.16, read off ES.glb) to 0.1 m inside
# the MS W wall (x -33.59, MS osm_footprint).
X_ES, X_MS, Y0, Y1 = -63.26, -33.49, 8.7, 13.8
DECK = F.floor("MS/F01")        # MS 01; ES 01 is 0.1 m higher (step hidden in ES) [plan: link on MS F01, room 1082]
# Deck-relative levels [seen SV 2023 "CLEARANCE 4.0 m" sign and band proportions; lidar roof 4.9, road -3.0]:
# soffit (4.0 m over Campus Pl NW), top of the concrete deck band, glazing head, roof.
Z = (-0.5, 0.35, 2.8, 3.4)
MATS = {"band": "cf_concrete_grey", "glass": "cf_glass_dark", "frame": "cf_mullion_black",
        "fascia": "cf_trim_dark", "roof": "cf_roof_white", "soffit": "cf_concrete_grey"}
SEAM_X = (-55.9, -48.6, -37.7)  # raised light joints across the smooth pale roof [seen City aerial 2026-09]
POST_X = (-5.9, 6.0)            # square concrete columns either side of the lane, under both faces [seen SV 2023]


def build():
    K = ak.Kit()
    K.tint["cf_roof_white"] = (0.80, 0.78, 0.74)          # pale grey-beige membrane [seen City aerial 2026-09]
    a, b, c, d = F.nb("MS", X_ES, Y0), F.nb("MS", X_MS, Y0), F.nb("MS", X_MS, Y1), F.nb("MS", X_ES, Y1)
    bk.pedway(K, mk.ring([a, b, c, d]), [(b, c), (d, a)], Z, MATS, mullion=2.0)
    for x in SEAM_X:
        ring = [F.nb("MS", *q) for q in ((x - 0.12, Y0 + 0.05), (x + 0.12, Y0 + 0.05), (x + 0.12, Y1 - 0.05), (x - 0.12, Y1 - 0.05))]
        with K.tinted((1.15, 1.15, 1.15)):
            ak.prism(K, mk.ring(ring), Z[3], Z[3] + 0.08, "cf_roof_white", "cf_roof_white", tag="hi")
    bk.tilt(K, a, DECK, b, DECK)
    clear = [bk.post(F, K, (x, y), 0.6, DECK + Z[0], "cf_concrete_grey")
             for x in POST_X for y in (a[1] + 0.4, d[1] - 0.4)]
    print("BR_ES_MS clear heights under the soffit at the posts:", clear)
    return K


# ----------------------------------------------------------- cameras ----
OVERVIEW = ((-14.0, 26.0, 6.0), (0.0, 0.0, DECK), 28.0)
SV = (800, 450)
CAMERAS = {"sv_n": ak.sv_cam(*F.osm(51.0803087, -114.1285387), -1.7 + 2.5 - F.G0, 180, 0, 75, SV)}  # view only


def main(render=True):
    return bk.run(build(), F, CODE, OUT, LO_MERGE, ("ES", "MS"), OVERVIEW, CAMERAS, render, name=NAME,
                  joins=JOINS, levels={"soffit_z": round(DECK + Z[0], 2), "deck_z": round(DECK, 2),
                                       "roof_z": round(DECK + Z[3], 2), "viewer_ground_y_at_origin": round(F.G0, 2)})


if __name__ == "__main__":
    main()
