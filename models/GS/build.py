"""GS (General Services Building) mobile exterior on the shared trim sheet. Sources: refpack/REFS.md.

    flatpak run org.blender.Blender -b --factory-startup --python /abs/models/GS/build.py
"""

import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "_service"))
import shed as sh  # noqa: E402
from shed import mk, rk  # noqa: E402
import bmesh  # noqa: E402

# size and centre from the floor-plan outline (agrees with the aerial roof); the OSM vertex mean
# sits 4.9 m north of the footprint centre because its north side has an extra node
CX, CY, W, D = 1.6, -4.9, 30.7, 45.5
EAVE, RIDGE = 4.3, 5.5                  # from street panoramas, +-0.5 m
DARK_X = (-3.75, 5.45)                  # charcoal bay on the north wall, x from the building centre
DOOR_X = (-3.35, -0.35)                 # white overhead door


def build(B, site):
    s = sh.Shed(B, W, D, EAVE, RIDGE)
    s.shell(roof_tint=(0.96, 0.99, 1.0))
    n = s.N
    u = lambda x: W / 2 - x             # the north wall runs east to west
    s.panel(n, u(DARK_X[1]), u(DARK_X[0]), -sh.DROP, tint=sh.CHARCOAL, off=0.04)
    sh.slab(n, u(DOOR_X[1]), u(DOOR_X[0]), 0, 3.2, "garage_door", 0.07, fit=True)
    for x0, x1 in ((0.45, 1.3), (-7.15, -6.3)):          # man doors
        sh.slab(n, u(x1), u(x0), 0, 2.15, "neutral", 0.07, tint=(0.18, 0.18, 0.20))
    n.box(u(0.95), u(0.4), 3.75, 4.0, 0.04, 0.4, "metal_light")          # lamp
    s.roof_box(-0.35, 0.35, 4.7, 6.9, RIDGE + 0.35)                      # ridge units [aerial]
    s.stack(4.2, -20.9, 0.45, s.top(4.2) + 0.9)                          # round roof vent
    sh.uv_spread(B)
    bmesh.ops.translate(B.bm, verts=B.bm.verts, vec=(CX, CY, 0))


CAMERAS = {
    # poses of the viewed (not committed) street panoramas, for comparison renders
    "view_only/nw": (((-45.9, 85.4, 3.6), (-17.2, 44.4, 3.6), 67.2), (1000, 600)),
}


def main(render=True):
    return rk.run(sh.site(HERE), build, RIDGE + 0.9, cameras=CAMERAS, name="General Services Building",
                  render=render, notes="Gable metal shed; size from the floor plan, centred on the OSM way. "
                  "East, south and west walls are plain (hardly visible in imagery).")


if __name__ == "__main__":
    main()
