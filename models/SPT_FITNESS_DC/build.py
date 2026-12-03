"""SPT_FITNESS_DC: UCalgary Active Living outdoor fitness area between the Dining Centre and the
Olympic Oval: a dark rubber pad raised on a grey block curb with two steps on its west side, two
white painted agility ladders, four white step-up platforms, and one yellow-and-red multi-station rig
(four A-frames under a top beam, red monkey bars, a grey duck-under wall, red step-ups) beside a red
decline sit-up bench. Sources: refpack/REFS.md.

Run inside Blender (headless is fine), from any .blend:
    import runpy; ns = runpy.run_path("/abs/models/SPT_FITNESS_DC/build.py"); result = ns["main"]()

Frame: +X east, +Y north, +Z up, metres; origin = OSM node/6086716385 (the station on the pad).
Pad frame: u across the pad (U_DEG CCW from east), v along it (north-north-west), centre C.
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
U_DEG = 23.0                # pad short axis, degrees CCW from east [aerial]
C = (0.74, 0.12)            # pad centre [aerial]
W, L = 5.0, 6.7             # pad across (u), along (v) [aerial]
RISE = 0.15                 # step riser; two steps up to the pad [seen]
STEPS = (-0.95, 0.25)       # v range of the steps on the west long edge [seen]
GREY_WALL = (0.62, 0.63, 0.64)
BEAM_Z = 2.7                # top beam [inferred]
RIG_U = 0.15                # rig beam runs along v at this u, parallel to the step edge [aerial, seen]
FRAMES = (-2.85, -1.95, -0.2, 0.3)  # A-frames along the beam: ends [aerial], count [seen], spacing [inferred]


def build():
    S = sk.Site(NODE["lat"], NODE["lon"], kit=ak.Kit())
    a = math.radians(U_DEG)
    U, V = np.array([math.cos(a), math.sin(a)]), np.array([-math.sin(a), math.cos(a)])
    xy = lambda u, v: np.array(C) + U * u + V * v
    z_walk = S.gz(*xy(-W / 2 - 0.6, sum(STEPS) / 2))
    top = z_walk + 3 * RISE                                                  # pad surface
    zb = min(S.foot(*xy(u, v)) for u in (-W / 2 - 0.6, W / 2) for v in (-L / 2, L / 2))
    P = lambda u, v, z: (*xy(u, v), top + z)
    y, r = sk.YELLOW, sk.RED

    S.tag = "lo"                                                             # block curb and rubber top
    S.box((*xy(0, 0), (zb + top) / 2), (W, L, top - zb), U_DEG, "concrete", (0.86, 0.86, 0.86))
    k = 0.3                                                                  # curb width [seen]
    S.face([P(-W / 2 + k, -L / 2 + k, 0.01), P(W / 2 - k, -L / 2 + k, 0.01), P(W / 2 - k, L / 2 - k, 0.01),
            P(-W / 2 + k, L / 2 - k, 0.01)], "cf_roof_black", out=(0, 0, 1))
    vm = sum(STEPS) / 2
    for n, d in ((1, 0.6), (2, 0.3)):                                        # two steps
        zt = z_walk + n * RISE
        S.box((*xy(-W / 2 - d / 2 + 0.03, vm), (zb + zt) / 2), (d + 0.06, STEPS[1] - STEPS[0], zt - zb), U_DEG,
              "concrete", (0.92, 0.92, 0.92))

    S.tag = "md"                                                             # painted agility ladders [seen]
    strip = lambda ua, ub, va, vb: S.face([P(ua, va, 0.02), P(ub, va, 0.02), P(ub, vb, 0.02), P(ua, vb, 0.02)],
                                          "white", out=(0, 0, 1))
    for v0, u0, u1 in ((2.6, -1.9, 1.7), (1.6, 0.2, 1.9)):                   # along u, rungs 0.4 m [seen]
        for vv in (v0 - 0.25, v0 + 0.22):
            strip(u0, u1, vv, vv + 0.03)
        n = round((u1 - u0) / 0.4)
        for i in range(n + 1):
            uu = u0 + i * (u1 - u0 - 0.03) / n
            strip(uu, uu + 0.03, v0 - 0.22, v0 + 0.22)
    for u, h in zip((-2.0, -1.45, -0.9, -0.35), (0.3, 0.45, 0.6, 0.45)):
        c = (u, 1.0)                                                         # white step-up platforms in a row [seen]
        S.box((*xy(*c), top + h - 0.03), (0.5, 0.5, 0.06), U_DEG, "white", bottom=True)
        S.bar(P(*c, 0), P(*c, h - 0.06), 0.1, "neutral", y)

    R = lambda t, s, z: P(RIG_U + s, t, z)                                   # rig frame: t along the beam
    S.tag = "lo"                                                             # rig: A-frames and top beam
    for t in FRAMES:
        for s in (-1, 1):                                                    # legs cross just under the beam
            S.bar(R(t + 0.5 * s, 0, 0), R(t - 0.06 * s, 0, BEAM_Z + 0.3), 0.11, "neutral", y)
    S.bar(R(FRAMES[0] - 0.2, 0, BEAM_Z), R(FRAMES[-1] + 0.2, 0, BEAM_Z), 0.12, "neutral", y, caps=(True, True))
    S.tag = "md"
    for s in (-1, 1):                                                        # red monkey bars [seen]
        S.bar(R(FRAMES[0] + 0.25, 0.3 * s, BEAM_Z - 0.3), R(FRAMES[-1] - 0.25, 0.3 * s, BEAM_Z - 0.3), 0.05, "neutral", r)
    S.tag = "hi"
    n = 9
    for i in range(n):
        t = FRAMES[0] + 0.35 + i * (FRAMES[-1] - FRAMES[0] - 0.7) / (n - 1)
        S.bar(R(t, -0.3, BEAM_Z - 0.3), R(t, 0.3, BEAM_Z - 0.3), 0.04, "neutral", r)
    S.tag = "md"
    # grey duck-under wall between the middle frames, a square hole on its south half: 4 panels [seen]
    w0, w1, z0, z1, h0, h1, k0, k1 = FRAMES[1] + 0.15, FRAMES[2] - 0.15, 0.3, 1.6, 0.75, 1.3, -1.5, -0.9
    for t0, t1, za, zb_ in ((w0, w1, z0, h0), (w0, w1, h1, z1), (w0, k0, h0, h1), (k1, w1, h0, h1)):
        S.box(R((t0 + t1) / 2, 0, (za + zb_) / 2), (0.06, t1 - t0, zb_ - za), U_DEG, "neutral", GREY_WALL, bottom=True)
    for t, h in ((FRAMES[0] + 0.3, 0.3), (FRAMES[0] + 0.65, 0.55), (FRAMES[0] + 1.0, 0.8)):   # red step-ups
        S.bar(R(t, -0.9, 0), R(t, -0.9, h), 0.06, "neutral", r)
        S.bar(R(t, -1.15, h), R(t, -0.65, h), 0.06, "neutral", r, caps=(True, True))
    S.bar(P(1.6, -2.1, 0.35), P(1.6, -0.9, 0.75), 0.45, "neutral", r, d=0.06, caps=(True, True))   # sit-up bench
    for v, h in ((-2.0, 0.35), (-1.0, 0.72)):
        S.bar(P(1.6, v, 0), P(1.6, v, h), 0.07, "neutral", r)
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
