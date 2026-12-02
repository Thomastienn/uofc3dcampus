"""RU: Rundle Hall mobile exterior, the 1965 twin of Kananaskis Hall: reuses models/KA/build.py
(frame, facade parts, hall) on its own OSM footprint. References in refpack/REFS.md.

Run inside Blender (headless is fine), from any .blend:
    import runpy; ns = runpy.run_path("/abs/models/RU/build.py"); result = ns["main"]()
"""

import os
import runpy

HERE = os.path.dirname(os.path.abspath(__file__))
KA = runpy.run_path(os.path.join(HERE, "..", "KA", "build.py"))
mk = KA["mk"]

CODE = "RU"
NAME = "Rundle Hall"
CORE = [7, 13, 21, 24, 34, 0]
WINGS = [[0, 1, 2, 3, 4, 6, 7], [13, 14, 15, 16, 17, 19, 20, 21], [24, 25, 26, 27, 28, 31, 33, 34]]
LONG = {(0, 1), (6, 7), (13, 14), (20, 21), (24, 25), (33, 34)}
ENDS = {(3, 4), (16, 17), (27, 28)}
DOORS = {(7, 13)}               # west junction, toward the residence courtyard [inferred]
PENT_TOP = 26.6                 # [DSM 26.5-26.8; no taller plant, unlike KA]

O, PTS, SKIRT = KA["frame"](HERE, 25619424)


def build():
    B = mk.Builder()
    KA["hall"](B, PTS, SKIRT, CORE, WINGS, ENDS, LONG, DOORS, plant=[], pent_top=PENT_TOP)
    return mk.finish(B, CODE)


def main(render=True):
    return KA["run"](CODE, HERE, O, build, PENT_TOP, 1, {}, render, name=NAME,
                     levels={"roof_z": KA["ROOF"], "core_z": KA["CORE_TOP"], "skirt_z": SKIRT})


if __name__ == "__main__":
    main()
