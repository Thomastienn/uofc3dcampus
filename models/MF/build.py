"""MF (Materials Handling) mobile exterior on the shared trim sheet. Sources: refpack/REFS.md.

    flatpak run org.blender.Blender -b --factory-startup --python /abs/models/MF/build.py
"""

import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "_service"))
import shed as sh  # noqa: E402
from shed import mk, rk  # noqa: E402

W, D = 23.1, 22.6                       # floor-plan outline (agrees with the aerial roof)
EAVE, RIDGE = 4.1, 5.2                  # from street panoramas, +-0.5 m
STACKS = ((2.4, 5.2, 0.10), (0.7, -1.6, 0.22), (0.7, -4.5, 0.22), (0.5, -7.8, 0.22))


def build(B, site):
    s = sh.Shed(B, W, D, EAVE, RIDGE)
    s.shell(roof_tint=(1.0, 1.0, 0.98))
    n = s.N
    u = lambda x: W / 2 - x             # the north wall runs east to west
    n.box(u(0.35), u(-0.05), 3.5, 3.75, 0.0, 0.35, "grey_dark")                      # wall lamp
    sh.slab(n, u(1.55), u(0.45), 1.0, 1.6, "louvres", 0.05, tint=(0.45, 0.45, 0.45))    # low vent
    for x in (-4.1, -3.6):                                                           # roof ladder
        n.box(u(x) - 0.04, u(x) + 0.04, 0.4, 5.5, 0.14, 0.22, "grey_dark")
        for z in (0.5, 2.5, 4.0):
            n.box(u(x) - 0.03, u(x) + 0.03, z, z + 0.05, 0.0, 0.15, "grey_dark")
    for k in range(13):
        n.box(u(-3.6), u(-4.1), 0.6 + 0.38 * k, 0.66 + 0.38 * k, 0.15, 0.21, "grey_dark")
    s.roof_box(-2.85, 0.15, -2.4, 4.6, 6.9)                                          # air handler
    for x0, x1 in ((-2.55, -1.45), (-1.25, -0.15)):                                  # its dark intakes
        sh.slab(mk.Wall(B, (0.15, 4.6), (-2.85, 4.6)), 0.15 - x1, 0.15 - x0, 5.65, 6.7, "louvres", 0.04,
                tint=(0.35, 0.36, 0.40))
    s.roof_box(-3.4, -1.2, 6.4, 10.2, 6.4)                                           # second unit
    for x, y, r in STACKS:
        s.stack(x, y, r, 8.0)
    s.stack(8.4, 8.2, 0.08, s.top(8.4) + 0.8)
    sh.uv_spread(B)


CAMERAS = {"view_only/n": (((25.2, 87.4, 4.8), (1.4, 9.6, 4.8), 113.7), (1000, 600))}


def main(render=True):
    return rk.run(sh.site(HERE), build, 8.0, cameras=CAMERAS, name="Materials Handling", render=render,
                  notes="Gable metal shed with roof plant; size from the floor plan, centred on the OSM way. "
                  "East, south and west walls are plain (not visible in imagery).")


if __name__ == "__main__":
    main()
