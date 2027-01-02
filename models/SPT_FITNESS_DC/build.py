"""SPT_FITNESS_DC: UCalgary Active Living outdoor fitness area between the Dining Centre and the
Olympic Oval: a dark rubber pad raised on a grey block curb with two steps on its south side, two
white painted agility ladders, four white step-up platforms, and one yellow-and-red multi-station rig
(two end frames under a top beam, red monkey bars, a grey duck-under wall, red step-ups) beside a red
decline sit-up bench. Sources: refpack/REFS.md.

Run inside Blender (headless is fine), from any .blend:
    import runpy; ns = runpy.run_path("/abs/models/SPT_FITNESS_DC/build.py"); result = ns["main"]()

Frame: +X east, +Y north, +Z up, metres; origin = OSM node/6086716385 (the station on the pad).
Pad frame: u along the pad (U_DEG CCW from east), v across it (north-north-west), centre C.
"""

import math
import os
import sys

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "_sports"))
import sportkit as sk  # noqa: E402
from sportkit import ak  # noqa: E402

CODE = os.environ.get("MK_CODE") or os.path.basename(HERE)
OUT = os.environ.get("MK_OUT") or HERE
REFS = 0                    # every photo is view-only
LO_MERGE = {"cf_trim_white": "cf_metal_white"}

OSM = sk.load_osm(HERE)
NODE = OSM[("node", 6086716385)]
# The City aerial of Sep 2026 (0.09 m) gives the pad and what stands on it; the photos of July 2026 how each piece is made. An older,
# coarser aerial had the pad at a third of its size and turned a quarter.
U_DEG = 23.3                # pad long axis, degrees CCW from east [aerial]
C = (4.93, 2.66)            # pad centre [aerial]
W, L = 14.9, 8.3            # pad along u, across v [aerial]
RISE = 0.15                 # step riser; two steps up to the pad [seen]
STEPS = (-3.7, -1.3)        # u range of the steps on the south edge, where the paved stub meets it [seen, aerial]
GREY_WALL = (0.62, 0.63, 0.64)
BEAM_Z = 2.7                # top beam [inferred]
RIG = (0.5, 4.9)            # u of the rig's two end frames [aerial]
LEG = 2.1                   # their feet, v from the beam [aerial]


def build():
    S = sk.Site(NODE["lat"], NODE["lon"], kit=ak.Kit())
    a = math.radians(U_DEG)
    U, V = np.array([math.cos(a), math.sin(a)]), np.array([-math.sin(a), math.cos(a)])
    xy = lambda u, v: np.array(C) + U * u + V * v
    um = sum(STEPS) / 2
    top = max([S.gz(*xy(um, -L / 2 - 0.6)) + 3 * RISE] + [S.gz(*xy(u, v)) + 0.15 for u in (-W / 2, W / 2) for v in (-L / 2, L / 2)])   # pad surface
    zb = min(S.foot(*xy(u, v)) for u in (-W / 2, W / 2) for v in (-L / 2 - 0.6, L / 2))
    P = lambda u, v, z: (*xy(u, v), top + z)
    y, r = sk.YELLOW, sk.RED

    S.tag = "lo"                                                             # block curb and rubber top
    S.box((*xy(0, 0), (zb + top) / 2), (W, L, top - zb), U_DEG, "concrete", (0.86, 0.86, 0.86))
    k = 0.35                                                                 # curb width [aerial]
    S.face([P(-W / 2 + k, -L / 2 + k, 0.01), P(W / 2 - k, -L / 2 + k, 0.01), P(W / 2 - k, L / 2 - k, 0.01),
            P(-W / 2 + k, L / 2 - k, 0.01)], "cf_roof_black", out=(0, 0, 1))
    for n, d in ((1, 0.6), (2, 0.3)):                                        # two steps
        zt = top - (3 - n) * RISE
        S.box((*xy(um, -L / 2 - d / 2 + 0.03), (zb + zt) / 2), (STEPS[1] - STEPS[0], d + 0.06, zt - zb), U_DEG,
              "concrete", (0.92, 0.92, 0.92))

    S.tag = "md"                                                             # painted agility ladders [seen], end to end [aerial]
    strip = lambda ua, ub, va, vb: S.face([P(ua, va, 0.02), P(ub, va, 0.02), P(ub, vb, 0.02), P(ua, vb, 0.02)],
                                          "white", out=(0, 0, 1))
    for v0, v1 in ((0.4, 3.3), (-3.2, -0.3)):
        for u in (-6.05, -5.55):
            strip(u, u + 0.05, v0, v1)
        for i in range(8):
            vv = v0 + i * (v1 - v0 - 0.05) / 7
            strip(-6.05, -5.5, vv, vv + 0.05)
    for (u, v), h in zip(((-3.4, 2.45), (-3.57, 0.55), (-3.85, -1.4), (-1.05, -0.65)), (0.3, 0.45, 0.6, 0.45)):
        S.box((*xy(u, v), top + h - 0.03), (0.6, 0.6, 0.06), U_DEG, "white", bottom=True)            # white step-up platforms
        S.bar(P(u, v, 0), P(u, v, h - 0.06), 0.1, "neutral", y)

    S.tag = "lo"                                                             # rig: two end frames, a top beam, a low beam
    for u in RIG:
        for s in (-1, 1):
            S.bar(P(u, LEG * s, 0), P(u, -0.06 * s, BEAM_Z + 0.1), 0.12, "neutral", y)
    S.bar(P(RIG[0] - 0.2, 0, BEAM_Z), P(RIG[1] + 0.2, 0, BEAM_Z), 0.13, "neutral", y, caps=(True, True))
    S.bar(P(RIG[0], -1.0, 1.4), P(RIG[1], -1.0, 1.4), 0.12, "neutral", y, caps=(True, True))
    S.tag = "md"
    u0, u1 = RIG[0] + 0.1, RIG[1] - 0.1
    for v in (0.55, 1.15):                                                   # red monkey bars beside the beam [seen]
        S.bar(P(u0, v, 1.95), P(u1, v, 1.95), 0.06, "neutral", r)
    for u in RIG:
        S.bar(P(u, 0.5, 1.95), P(u, 1.2, 1.95), 0.08, "neutral", y)
    S.tag = "hi"
    for i in range(11):
        u = u0 + 0.2 + i * (u1 - u0 - 0.4) / 10
        S.bar(P(u, 0.55, 1.95), P(u, 1.15, 1.95), 0.04, "neutral", r)
    S.tag = "md"
    # grey duck-under wall below the beam with a square hole: 4 panels [seen]
    w0, w1, z0, z1, h0, h1, k0, k1 = 2.2, 4.3, 0.3, 1.7, 0.75, 1.3, 2.6, 3.2
    for ua, ub, za, zb_ in ((w0, w1, z0, h0), (w0, w1, h1, z1), (w0, k0, h0, h1), (k1, w1, h0, h1)):
        S.box((*xy((ua + ub) / 2, 0), top + (za + zb_) / 2), (ub - ua, 0.06, zb_ - za), U_DEG, "neutral", GREY_WALL, bottom=True)
    for u in (w0, w1):
        S.bar(P(u, 0, 0), P(u, 0, BEAM_Z), 0.08, "neutral", y)
    for u, h in ((0.95, 0.3), (1.3, 0.55), (1.65, 0.8)):                     # red step-ups
        S.bar(P(u, -0.45, 0), P(u, -0.45, h), 0.06, "neutral", r)
        S.bar(P(u, -0.7, h), P(u, -0.2, h), 0.06, "neutral", r, caps=(True, True))
    S.bar(P(2.3, -1.75, 0.35), P(3.5, -1.6, 0.75), 0.45, "neutral", r, d=0.06, caps=(True, True))   # sit-up bench
    for u, h in ((2.4, 0.35), (3.4, 0.72)):
        S.bar(P(u, -1.7, 0), P(u, -1.7, h), 0.07, "neutral", r)
    return S


CAMERAS = {}
# UC Geospatial pano 51.0760227,-114.1344291 (Jul 2026), heading 340 (its north is ~70 deg off), vfov 75, scratchpad screenshot 760x449
VIEWS = {"sv_se": ak.sv_cam(-7.31, -2.65, 0.95, 67, 0, 75, (760, 449))}   # pano GPS is ~6 m off: placed from the steps


def main(render=True):
    S = build()
    cams = {"overview": (((-11.0, -13.0, 7.0), (0.7, 0.0, 0.2), 35.0), (960, 640)), **CAMERAS}
    return sk.run_ak(CODE, OUT, S, REFS, "Outdoor Fitness Area", "node/6086716385", cams, LO_MERGE, render, views=VIEWS,
                     osm_nodes=["node/6086716385", "node/12259750125", "node/12259750126"])


if __name__ == "__main__":
    main()
