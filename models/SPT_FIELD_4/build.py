"""SPT_FIELD_4: Field 4 (grass pitch): two full-size goals and six light poles. Sources: refpack/REFS.md.

Run inside Blender (headless is fine), from any .blend:
    import runpy; ns = runpy.run_path("/abs/models/SPT_FIELD_4/build.py"); result = ns["main"]()

Frame: +X east, +Y north, +Z up, metres; origin = vertex-mean centroid of pitch way/189431069.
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
PITCH = sk.ring_latlon(OSM[("way", 189431069)])
SOCCER = dict(width=7.32, height=2.44, depth=2.0)      # full-size portable goal (aerial: ~7.5 m wide)
# read off Esri World Imagery (view only), ~0.5 m: west goal line centre, mouth west like the east goal
WEST_GOAL = (51.0765214, -114.1390696)
# pole bases (lat, lon, floodlights); heads lean in the aerial, bases ~1.5 m outside the drawn edges
POLES = [(51.0767929, -114.1393100, 5), (51.0767929, -114.1388357, 4), (51.0767929, -114.1383643, 4),
         (51.0762671, -114.1393100, 5), (51.0762671, -114.1388357, 4), (51.0762671, -114.1383643, 4)]
POLE_H = 17.0               # [inferred: ~24 m shadows vs ~21 m for Field 5's 15 m poles, same image]


def build():
    S = sk.Site(*sk.centroid(PITCH))
    for (x, y), aim in sk.pitch_ends(S, PITCH):      # east goal on the drawn east end [aerial]
        if x > 0:
            S.goal(x, y, aim, **SOCCER)
    S.goal(*S.xy(*WEST_GOAL), 180.0, **SOCCER)
    for lat, lon, lamps in POLES:
        x, y = S.xy(lat, lon)
        S.floodlight(x, y, POLE_H, aim=-90 if y > 0 else 90, lamps=lamps)
    return S


def main(render=True):
    S = build()
    cams = {"overview": (((-80.0, -95.0, 55.0), (0.0, 0.0, 0.0), 35.0), (960, 640))}
    return sk.run(CODE, OUT, S, POLE_H, REFS, "Field 4", "way/189431069", cams, render)


if __name__ == "__main__":
    main()
