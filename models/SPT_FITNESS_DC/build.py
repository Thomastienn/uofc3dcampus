"""SPT_FITNESS_DC: UCalgary Active Living outdoor fitness area between the Dining Centre and the
Olympic Oval: one yellow-and-red multi-station rig (A-frames, inclined monkey bars, a grey
over/under/through wall, step-ups) and a sit-up bench on a dark rubber pad. Sources: refpack/REFS.md.

Run inside Blender (headless is fine), from any .blend:
    import runpy; ns = runpy.run_path("/abs/models/SPT_FITNESS_DC/build.py"); result = ns["main"]()

Frame: +X east, +Y north, +Z up, metres; origin = OSM node/6086716385 (the station on the pad).
"""

import math
import os
import sys

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "_sports"))
import sportkit as sk  # noqa: E402

CODE = os.environ.get("MK_CODE") or os.path.basename(HERE)
OUT = os.environ.get("MK_OUT") or HERE
REFS = 0                    # the photo is view-only

OSM = sk.load_osm(HERE)
NODE = OSM[("node", 6086716385)]
AXIS = -55.0                # rig and pad long axis, degrees CCW from east (pad edge on the aerial)
GREY_WALL = (0.62, 0.63, 0.64)
PAD = (0.30, 0.30, 0.32)


def build():
    S = sk.Site(NODE["lat"], NODE["lon"])
    a = math.radians(AXIS)
    U, V = np.array([math.cos(a), math.sin(a)]), np.array([-math.sin(a), math.cos(a)])
    g = S.gz(0, 0)
    P = lambda u, v, z: (*(U * u + V * v), g + z)
    S.box(P(0, 0.3, -0.06), (9.0, 5.0, 0.16), AXIS, "neutral", PAD)          # rubber pad [inferred size]
    y, r = sk.YELLOW, sk.RED
    for u, top in ((-3.3, 3.2), (-0.4, 3.0), (3.0, 2.8)):                    # yellow A-frames [seen]
        for v in (-0.85, 0.85):
            S.bar(P(u, v, -0.1), P(u, 0, top), 0.11, "neutral", y)
    S.bar(P(-3.5, 0, 3.2), P(3.2, 0, 2.8), 0.12, "neutral", y)              # top beam
    for v in (-0.3, 0.3):                                                    # red inclined monkey bars
        S.bar(P(-3.3, v, 3.05), P(3.0, v, 2.65), 0.05, "neutral", r)
    for k in range(7):
        u = -3.0 + k * 0.95
        z = 3.05 - 0.4 * (u + 3.3) / 6.3
        S.bar(P(u, -0.3, z), P(u, 0.3, z), 0.04, "neutral", r)
    # grey wall with a duck-under opening: four boxes around the hole [seen]
    w0, w1, z0, z1, h0, h1, k0, k1 = 0.2, 2.8, 0.3, 2.2, 1.0, 1.6, 0.9, 1.7
    um = lambda u0, u1: (u0 + u1) / 2
    for u0, u1, za, zb in ((w0, w1, z0, h0), (w0, w1, h1, z1), (w0, k0, h0, h1), (k1, w1, h0, h1)):
        S.box(P(um(u0, u1), 0, (za + zb) / 2), (u1 - u0, 0.1, zb - za), AXIS, "neutral", GREY_WALL, bottom=True)
    for u, h in ((-2.6, 0.3), (-2.2, 0.55), (-1.8, 0.8)):                    # red step-ups
        S.bar(P(u, -0.5, -0.1), P(u, -0.5, h), 0.06, "neutral", r)
        S.bar(P(u, -0.75, h), P(u, -0.25, h), 0.06, "neutral", r)
    S.bar(P(-4.0, 1.7, 0.5), P(-3.6, 2.9, 0.9), 0.5, "neutral", (0.2, 0.2, 0.21), d=0.06)   # sit-up bench
    for u in (-3.95, -3.65):
        S.bar(P(u, 1.8, -0.1), P(u, 1.8, 0.5), 0.07, "neutral", y)
        S.bar(P(u, 2.8, -0.1), P(u, 2.8, 0.88), 0.07, "neutral", y)
    return S


def main(render=True):
    S = build()
    cams = {"overview": (((-12.0, -14.0, 7.0), (0.0, 0.0, 0.8), 35.0), (960, 640))}
    return sk.run(CODE, OUT, S, 3.2, REFS, "Outdoor Fitness Area", "node/6086716385", cams, render,
                  osm_nodes=["node/6086716385", "node/12259750125", "node/12259750126"])


if __name__ == "__main__":
    main()
