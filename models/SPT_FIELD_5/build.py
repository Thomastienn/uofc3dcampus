"""SPT_FIELD_5: Field 5 (grass soccer pitch, lit). A full-size goal on each end of the drawn pitch and six light poles along the long sides. Sources: refpack/REFS.md.

Run inside Blender (headless is fine), from any .blend:
    import runpy; ns = runpy.run_path("/abs/models/SPT_FIELD_5/build.py"); result = ns["main"]()

Frame: +X east, +Y north, +Z up, metres; origin = vertex-mean centroid of pitch way/189431067.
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
PITCH = sk.ring_latlon(OSM[("way", 189431067)])
SOCCER = dict(width=7.32, height=2.44, depth=2.0)      # full-size portable goal (aerial: ~7.5 m wide)
EAST_GOAL = (51.0763953, -114.1396629)   # goal line centre on Esri World Imagery, 7.8 m inside the OSM east edge [aerial]
POLE_H = 15.0                # [inferred; ~21 m shadows on the aerial]
# light poles: east-west positions read off Esri World Imagery (view only); they stand 1 m outside
# the drawn north and south edges [inferred: the aerial puts the south row ~3 m inside the OSM edge]
POLE_LON = (-114.1408010, -114.1402660, -114.1397240)


def build():
    S = sk.Site(*sk.centroid(PITCH))
    for (x, y), aim in sk.pitch_ends(S, PITCH):      # west goal on the drawn pitch end [aerial: ~2 m off]
        S.goal(*(S.xy(*EAST_GOAL) if x > 0 else (x, y)), aim, **SOCCER)
    ys = [S.xy(*p)[1] for p in PITCH]
    for lon in POLE_LON:
        x = S.xy(S.lat0, lon)[0]
        S.floodlight(x, max(ys) + 1.0, POLE_H, aim=-90, lamps=2)
        S.floodlight(x, min(ys) - 1.0, POLE_H, aim=90, lamps=2)
    return S


def main(render=True):
    S = build()
    cams = {"overview": (((-110.0, -130.0, 75.0), (0.0, 0.0, 3.0), 35.0), (960, 640))}
    return sk.run(CODE, OUT, S, 15.0, REFS, "Field 5", "way/189431067", cams, render)


if __name__ == "__main__":
    main()
