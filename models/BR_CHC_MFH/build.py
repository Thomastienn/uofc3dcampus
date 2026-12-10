"""BR_CHC_MFH: Craigie Hall C - Murray Fraser Hall level-02 pedway, SW part (OSM way/35961865, building=bridge),
archkit tiers. References in refpack/REFS.md; frame and helpers in models/_tools/bridgekit.py.

Run inside Blender (headless is fine):
    import runpy; meta = runpy.run_path("/abs/models/BR_CHC_MFH/build.py")["main"]()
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
F = bk.Frame(HERE, 35961865)
MFH = runpy.run_path(os.path.join(HERE, "..", "MFH", "build.py"))
LO_MERGE = {"cf_precast_cream": "cf_glass_green", "cf_roof_white": "cf_concrete_grey", "cf_mullion_black": "cf_concrete_grey"}

# ------------------------------------------------------------- BUILD ----
NAME = "Craigie Hall C - Murray Fraser Hall pedway"
JOINS = {"MFH": "02", "CHC": "02 (CHC F02 is 0.9 m higher in the viewer, step hidden in CHC; abuts the CHC "
                             "lecture-theatre wing face)"}
# MFH models the NE part of the pedway (models/MFH/build.py PED, MFH frame). This model runs from its SW end
# edge on along the same axis until each long edge meets the CHC lecture-theatre wing (models/CHC/build.py
# WING, CHC frame): the N edge its NE face, the S edge the small bump at its E end, both 0.1 m into the wall.
# The Esri aerial shows the roof running to that face, ~4 m past the OSM end. The far end between them is shut.
A, Bm = F.nb("MFH", -33.85, -25.45), F.nb("MFH", -32.05, -28.55)
_d = (-6.35, -2.95)                                 # MFH PED long axis, towards CHC
AX = (_d[0] / math.hypot(*_d), _d[1] / math.hypot(*_d))
NE_FACE = (F.nb("CHC", 5.41, 23.31), F.nb("CHC", 13.78, 9.36))
BUMP = (F.nb("CHC", 17.31, 11.35), F.nb("CHC", 16.48, 12.8))
SOFFIT, DECK, ROOF = (F.nbz("MFH", z) for z in MFH["PED_Z"])    # as MFH's half [roof: lidar 11.1]
BRICK = MFH["BRICK"]
SPANDREL = MFH["CREAM"]                             # tinted pale grey-green below [seen sv SE 2026-09]


def meet(p, a, b, into=0.1):
    """Where the line p + t AX crosses the line a-b, then `into` further along AX."""
    ex, ey = b[0] - a[0], b[1] - a[1]
    t = ((a[0] - p[0]) * ey - (a[1] - p[1]) * ex) / (AX[0] * ey - AX[1] * ex) + into
    return p[0] + AX[0] * t, p[1] + AX[1] * t


def build():
    K = ak.Kit()
    K.tint[BRICK] = (1.0, 0.9, 0.95)                # salmon brick, as MFH [seen sv SE 2026-09: orange-salmon]
    K.tint[SPANDREL] = (0.78, 0.88, 0.82)
    a2, b2 = meet(A, *NE_FACE), meet(Bm, *BUMP)
    ring = mk.ring([A, a2, b2, Bm])
    for i, w in enumerate(ak.walls(ring)):
        if {ring[i], ring[(i + 1) % 4]} == {A, Bm}:
            continue                                # joins MFH's half
        w.quad(K, "lo", "cf_concrete_grey", 0, w.L, SOFFIT, DECK)
        if w.L < 5:                                 # shut far end against the CHC wing: plain brick [unseen]
            w.quad(K, "lo", BRICK, 0, w.L, DECK, ROOF)
            continue
        # Panes ~3.4 m wide on ~4.6 m pitch (brick piers ~1.2 m) [seen sv SE 2026-09]; pale spandrel on the lower
        # 40% of each pane [seen sv SE 2026-09]. Sill/head heights (DECK+1.0 / ROOF-1.5) stay as MFH's half
        # [seen MFH sv_nw4]; the photo suggests a lower sill and a 1 m brick head [inferred: lidar roof 11.1 m
        # may include a parapet/plant the photo does not separate].
        ops = []
        for a, b in ak.spaced(w.L, 3.4, 4.6, 0.6):
            zm = DECK + 1.0 + 0.4 * (ROOF - 2.5 - DECK)
            ops += [(a, b, DECK + 1.0, zm, SPANDREL), (a, b, zm, ROOF - 1.5)]
        MFH["windows"](K, w, DECK, ROOF, BRICK, ops, mullion=1.7)
    K.poly("lo", "cf_roof_white", ring, ROOF)
    K.poly("lo", "cf_concrete_grey", ring, SOFFIT, up=False)
    return K


# ----------------------------------------------------------- cameras ----
OVERVIEW = ((-22.0, 26.0, 14.0), (0.0, -1.0, DECK), 35.0)
# Street View (view only, renders/view_only/): pano 51.0766103,-114.1285434, heading 330, tilt 98, vfov 35 [sv_SE_zoom]
_PX, _PY = F.osm(51.0766103, -114.1285434)
VIEWS = {"sv_SE": ak.sv_cam(_PX, _PY, F.ground(_PX, _PY) + 1.0, 322, 6, 35, (1280, 577))}


def main(render=True):
    return bk.run(build(), F, CODE, OUT, LO_MERGE, ("MFH", "CHC"), OVERVIEW, VIEWS, render, name=NAME,
                  joins=JOINS, levels={"soffit_z": round(SOFFIT, 2), "deck_z": round(DECK, 2),
                                       "roof_z": round(ROOF, 2), "viewer_ground_y_at_origin": round(F.G0, 2)})


if __name__ == "__main__":
    main()
