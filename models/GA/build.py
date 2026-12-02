"""GA (Spy Hill garage) mobile exterior on the shared trim sheet. Sources: refpack/REFS.md.

Run inside Blender (headless is fine):
    import runpy; runpy.run_path("/abs/models/GA/build.py")["main"]()
"""

import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "_far"))
import farkit as fk  # noqa: E402

W_EW, W_NS, ANGLE = 8.9, 8.76, -4.96        # OSM rectangle [osm]
EAVE, RIDGE = 3.4, 4.9                      # from the 3 m doors in the west gable [seen, approx]

SIDING = (0.90, 0.85, 0.69)                 # tan siding [seen]
ROOF = (0.52, 0.49, 0.45)                   # grey-brown shingles [seen]
WHITE = (0.95, 0.95, 0.94)


def build(B):
    _, _, _, west = fk.gable(B, 0.0, 0.0, W_EW, W_NS, ANGLE, EAVE, RIDGE, "stucco", SIDING,
                             "roof_gravel", ROOF, over=0.45, edge=WHITE)
    # west gable (u runs north to south): two overhead doors, each with a small window, and a vent [seen]
    for u in (0.8, 4.65):
        fk.door(west, u, 3.15, 2.95, panes=1)
    west.quad(west.L / 2 - 0.22, west.L / 2 + 0.22, 3.65, 4.15, "louvre_mech", off=0.05, fit=True)


def main(render=True):
    meta = fk.run(HERE, build, RIDGE + 0.1, name="Spy Hill Garage", render=render,
                  cameras={"vo_w": (((-22.0, 0.5, 1.7), (0.0, 0.0, 2.2), 35.0), (900, 600))},
                  notes="Spy Hill campus. No free-licence photo; massing from view-only panoramas and aerial. "
                        "North, east and south faces are plain (not seen close). Heights are approximate.")
    print(meta)
    return meta


if __name__ == "__main__":
    main()
