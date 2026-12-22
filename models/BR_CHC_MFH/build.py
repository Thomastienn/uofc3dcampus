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
LO_MERGE = {"cf_roof_white": "cf_precast_cream", "cf_mullion_silver": "cf_glass_clear",
            "cf_glass_skylight": "cf_glass_clear"}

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
DZ = F.nbz("MFH", 0)                                # MFH height -> this frame
BRICK, CREAM, GLASS = (MFH[m] for m in ("BRICK", "CREAM", "PED_GLASS"))
PIER = (10.3, 1.3, 2.9)                             # pier under the beam: s from the MFH wall, length, width
LINK = 0.8                                          # full-height glazed bay between the brick and the CHC wall (S face)


def meet(p, a, b, into=0.1):
    """Where the line p + t AX crosses the line a-b, then `into` further along AX."""
    ex, ey = b[0] - a[0], b[1] - a[1]
    t = ((a[0] - p[0]) * ey - (a[1] - p[1]) * ex) / (AX[0] * ey - AX[1] * ex) + into
    return p[0] + AX[0] * t, p[1] + AX[1] * t


def build():
    """The faces come from MFH's ped_face(), so windows, beam and brick run on across the joint [sv_SE_zoom, Sep 2026]."""
    K = ak.Kit()
    K.tint.update(MFH["TINT"])
    a2, b2 = meet(A, *NE_FACE), meet(Bm, *BUMP)
    ring = mk.ring([A, a2, b2, Bm])
    ped = {("N" if w.n[1] > 0 else "S"): w.L - MFH["PED_START"]["N" if w.n[1] > 0 else "S"]
           for w in ak.walls(mk.ring(MFH["PED"])) if w.L > 5}         # s at the joint
    for i, w in enumerate(ak.walls(ring)):
        if {ring[i], ring[(i + 1) % 4]} == {A, Bm}:
            continue                                # joins MFH's half
        if {ring[i], ring[(i + 1) % 4]} == {a2, b2}:  # shut far end against the CHC wing: plain brick [unseen]
            w.quad(K, "lo", CREAM, 0, w.L, SOFFIT, 6.9 + DZ)
            w.quad(K, "lo", BRICK, 0, w.L, 6.9 + DZ, ROOF)
        elif w.n[1] > 0:
            MFH["ped_face"](K, w, -ped["N"], 1, MFH["PED_WIN"]["N"], 0, w.L, DZ, MFH["PED_WIN"]["N"][1:])
        else:
            u = LINK + 0.1                          # 0.1 m of the edge is inside the CHC wall
            MFH["ped_face"](K, w, w.L + ped["S"], -1, MFH["PED_WIN"]["S"], u, w.L, DZ, MFH["PED_WIN"]["S"][1:])
            w.quad(K, "lo", CREAM, 0, u, SOFFIT, 6.9 + DZ)
            with K.tinted(MFH["PED_PANE"]):
                w.quad(K, "lo", GLASS, 0, u, 6.9 + DZ, ROOF, o=-0.1)
            MFH["bars"](K, w, 0, u, 6.9 + DZ, ROOF, (), (8.1 + DZ, 9.65 + DZ), -0.1)
    c, n = ak.Wall(A, a2), PIER[0] - ped["N"]
    x, y = c.p(n, -math.dist(A, Bm) / 2, 0)[:2]
    ak.prism(K, mk.rect(x, y, PIER[1], PIER[2], math.degrees(math.atan2(c.t[1], c.t[0]))),
             F.ground(x, y) - 0.9, SOFFIT, CREAM, None)          # the terrain drops 0.9 m across it
    with K.tinted(MFH["PED_ROOF"]):
        K.poly("lo", "cf_roof_white", ring, ROOF)
    K.poly("lo", CREAM, ring, SOFFIT, up=False)
    return K


# ----------------------------------------------------------- cameras ----
OVERVIEW = ((-22.0, 26.0, 14.0), (0.0, -1.0, DECK), 35.0)
# Street View (view only, renders/view_only/): sv_SE_zoom.png, fitted on the bridge ends and its three edges.
_PX, _PY = F.nb("MFH", -20.1, -50.9)
VIEWS = {"sv_SE": ak.sv_cam(_PX, _PY, F.nbz("MFH", 0.9), 327.7, 16.5, 35, (1280, 577))}


def main(render=True):
    return bk.run(build(), F, CODE, OUT, LO_MERGE, ("MFH", "CHC"), OVERVIEW, VIEWS, render, name=NAME,
                  joins=JOINS, levels={"soffit_z": round(SOFFIT, 2), "deck_z": round(DECK, 2),
                                       "roof_z": round(ROOF, 2), "viewer_ground_y_at_origin": round(F.G0, 2)})


if __name__ == "__main__":
    main()
