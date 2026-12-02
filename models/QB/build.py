"""QB (Quarantine Barn, Spy Hill) mobile exterior on the shared trim sheet. Sources: refpack/REFS.md.

Run inside Blender (headless is fine):
    import runpy; runpy.run_path("/abs/models/QB/build.py")["main"]()
"""

import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "_far"))
import farkit as fk  # noqa: E402
from farkit import mk  # noqa: E402

X0, X1, Y0, Y1 = -15.9, 15.7, -8.0, 10.4    # main barn: OSM width, roof depth from the aerial [seen]
EAVE, RIDGE = 4.5, 6.8                      # scaled off the 18.4 m east gable [seen, approx]
PORCH = (7.0, 14.6, -11.0, -8.0)            # south-east lean-to [plan, aerial]

WALL = (0.92, 0.89, 0.72)                   # khaki ribbed steel [seen]
ROOF = (0.93, 0.92, 0.87)                   # off-white ribbed steel roof [seen]
WHITE = (0.96, 0.96, 0.95)


def build(B):
    south, east, north, west = fk.gable(B, (X0 + X1) / 2, (Y0 + Y1) / 2, X1 - X0, Y1 - Y0, 0.0, EAVE, RIDGE,
                                        "ribbed_metal", WALL, "metal_seam", ROOF, over=0.35)
    # east gable: two overhead doors and four small vents under the ridge [seen]
    for u in (1.3, 12.2):
        fk.door(east, u, 4.8, 3.9, panes=4)
    for i in range(4):
        u = east.L / 2 - 1.55 + 0.85 * i
        east.quad(u, u + 0.45, 5.25, 5.95, "louvre_mech", off=0.05, fit=True)
    # north face: a row of small high windows [seen]
    for i in range(13):
        u = 1.3 + i * (north.L - 2.6) / 13 + 0.5
        north.quad(u - 0.08, u + 1.28, 2.82, 3.88, "neutral", off=0.04, tint=WHITE)
        north.quad(u, u + 1.2, 2.9, 3.8, "glass_black", off=0.07)
    # lean-to against the south wall, roof falling away from the barn [seen], its door facing east
    x0, x1, y0, y1 = PORCH
    low, high = 2.9, 3.5
    ring = mk.rect((x0 + x1) / 2, (y0 + y1) / 2, x1 - x0, y1 - y0)
    s, e, _, w = mk.walls(B, ring)
    for W in (s, e, w):                                         # no north side: that is the barn wall
        W.quad(0, None, fk.SKIRT, 0, "neutral", tint=fk.SKIRT_TINT)
    s.quad(0, None, 0, low, "ribbed_metal", tint=WALL)
    for W, tops in ((e, (low, high)), (w, (high, low))):
        fk.wpoly(W, [(0, 0), (W.L, 0), (W.L, tops[1]), (0, tops[0])], "ribbed_metal", WALL)
    fk.slab(B, [(x0 - 0.25, y0 - 0.3, low + 0.05), (x1 + 0.25, y0 - 0.3, low + 0.05),
                (x1 + 0.25, y1, high + 0.15), (x0 - 0.25, y1, high + 0.15)], 0.1, "metal_seam", ROOF, ridge=True)
    e.quad(0.9, 1.9, 0, 2.25, "neutral", off=0.05, tint=WHITE)


def main(render=True):
    meta = fk.run(HERE, build, RIDGE + 0.1, name="Quarantine Barn", render=render,
                  cameras={"vo_e": (((55.0, -3.0, 1.7), (15.0, 1.0, 3.2), 32.0), (900, 600)),
                           "vo_nw": (((-45.0, 48.0, 1.7), (-2.0, 5.0, 3.0), 35.0), (900, 600))},
                  notes="Spy Hill campus. No free-licence photo; massing from view-only panoramas and aerial. "
                        "West and south faces and all heights are approximate. The yard pens are not modelled.")
    print(meta)
    return meta


if __name__ == "__main__":
    main()
