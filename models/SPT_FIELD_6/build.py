"""SPT_FIELD_6: Hawkings Field (UCalgary Field 6), the lit artificial-turf field hockey pitch:
perimeter chain-link fence on a low curb, two match goals, two practice goals east of a ball-stop net,
six floodlight masts, two aluminium bleachers, the white scorer hut and the store outside the
north fence. Sources: refpack/REFS.md.

Run inside Blender (headless is fine), from any .blend:
    import runpy; ns = runpy.run_path("/abs/models/SPT_FIELD_6/build.py"); result = ns["main"]()

Frame: +X east, +Y north, +Z up, metres; origin = vertex-mean centroid of pitch way/189431065.
Objects stand on data/terrain.json under them (models/_sports/sportkit.py).
"""

import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "_sports"))
import sportkit as sk  # noqa: E402

CODE = os.environ.get("MK_CODE") or os.path.basename(HERE)
OUT = os.environ.get("MK_OUT") or HERE
REFS = 0                    # every photo was view-only (refs/view_only/)

OSM = sk.load_osm(HERE)
PITCH = sk.ring_latlon(OSM[("way", 189431065)])
MASTS = [(OSM[("node", i)]["lat"], OSM[("node", i)]["lon"]) for i in range(10276622954, 10276622960)]
# read off Esri World Imagery (view only), about 0.5 m
FENCE = [(51.0775064, -114.1408534), (51.0775064, -114.1390416), (51.0769275, -114.1390416), (51.0769275, -114.1408534)]
PRACTICE_GOALS = [((51.0774586, -114.1392214), -90.0), ((51.0769640, -114.1392214), 90.0)]    # both ends of the practice strip, mouths inwards [City aerial, Sep 2026]
NET = [(51.0774550, -114.1394010), (51.0769696, -114.1394010)]
# flat white huts north of the walk: (centre, along x m, along y m, height) [City aerial, Sep 2026; heights from their shadows]
HUTS = [((51.0775297, -114.1402162), 3.1, 3.1, 2.6),    # the scorers'
        ((51.0775845, -114.1395477), 3.1, 3.0, 2.8)]    # the store; two garden sheds beside it are map details (details/seen/oval.ts)
# Esri footprints; heights from LiDAR DSM ridges [seen]; eaves [inferred from Street View]
BLEACHERS = [((51.0775089, -114.1405034), (51.0775089, -114.1403881)),   # front edges, seats rising north
             ((51.0775072, -114.1398463), (51.0775072, -114.1397578))]

FENCE_H = 3.6       # [seen >= 3.2 m in the goal-end photo; top inferred]
MAST_H = 18.0       # [inferred]
NET_H = 4.0         # [inferred from its shadow]
HOCKEY = dict(width=3.66, height=2.14, depth=1.2, post=0.08, board=(0.46, (0.22, 0.24, 0.27)))


def build():
    S = sk.Site(*sk.centroid(PITCH))
    fence = [S.xy(*p) for p in FENCE]
    S.kerb(fence, h=0.3)
    S.fence(fence, FENCE_H, step=6.0, rails=(1.0, 0.62))
    for (x, y), aim in sk.pitch_ends(S, PITCH):
        S.goal(x, y, aim, **HOCKEY)
    for ll, aim in PRACTICE_GOALS:
        S.goal(*S.xy(*ll), aim, **HOCKEY)
    S.fence([S.xy(*p) for p in NET], NET_H, step=6.0, closed=False, rails=(1.0, 0.5), tint=sk.DARK)
    for lat, lon in MASTS:
        x, y = S.xy(lat, lon)
        S.floodlight(x, y, MAST_H, aim=-90 if y > 0 else 90, lamps=4, r0=0.3, r1=0.16)
    for a, b in BLEACHERS:
        S.bleacher(S.xy(*a), S.xy(*b), rows=3)
    for ll, w, d, h in HUTS:
        x, y = S.xy(*ll)
        S.box((x, y, S.gz(x, y) + h / 2 - 0.1), (w, d, h + 0.2), 0.0, "white", (0.95, 0.95, 0.94))
    return S


CAMERAS = {
    "walk_ne": (((95.0, 55.0, 2.0), (0.0, 0.0, 3.0), 26.0), (960, 540)),
    "sv_n": (((8.5, 135.0, 2.5), (14.0, 35.0, 0.5), 60.0), (1000, 330)),     # 2024 Street View pano, University Dr
}


def main(render=True):
    S = build()
    cams = {"overview": (((-120.0, -150.0, 85.0), (0.0, 0.0, 2.0), 35.0), (960, 640)), **CAMERAS}
    return sk.run(CODE, OUT, S, MAST_H, REFS, "Hawkings Field (Field 6)", "way/189431065", cams, render,
                  osm_nodes={"floodlight_masts": [f"node/{i}" for i in range(10276622954, 10276622960)]})


if __name__ == "__main__":
    main()
