"""SPT_FIELD_7: Field 7 (grass soccer pitch). A full-size goal on each end of the drawn pitch. Sources: refpack/REFS.md.

Run inside Blender (headless is fine), from any .blend:
    import runpy; ns = runpy.run_path("/abs/models/SPT_FIELD_7/build.py"); result = ns["main"]()

Frame: +X east, +Y north, +Z up, metres; origin = vertex-mean centroid of pitch way/189431063.
Objects stand on data/terrain.json under them (models/_sports/sportkit.py).
"""

import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "_sports"))
import sportkit as sk  # noqa: E402

CODE = os.environ.get("MK_CODE") or os.path.basename(HERE)
OUT = os.environ.get("MK_OUT") or HERE
REFS = 0                    # no committable photos

OSM = sk.load_osm(HERE)
PITCH = sk.ring_latlon(OSM[("way", 189431063)])
SOCCER = dict(width=7.32, height=2.44, depth=2.0)      # full-size portable goal (aerial: ~7.5 m wide)


def build():
    S = sk.Site(*sk.centroid(PITCH))
    for (x, y), aim in sk.pitch_ends(S, PITCH):      # goals on the drawn pitch ends [inferred]
        S.goal(x, y, aim, **SOCCER)
    return S


def main(render=True):
    S = build()
    cams = {"overview": (((-120.0, -140.0, 80.0), (0.0, 0.0, 0.0), 35.0), (960, 640))}
    return sk.run(CODE, OUT, S, 2.6, REFS, "Field 7", "way/189431063", cams, render)


if __name__ == "__main__":
    main()
