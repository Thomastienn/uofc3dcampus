"""SPT_CASCADE_COURTS: Cascade Athletic Courts, the outdoor asphalt pad behind Cascade Hall:
four tennis courts (nets and posts), four basketball hoops and the perimeter chain-link fence.
Sources: refpack/REFS.md.

Run inside Blender (headless is fine), from any .blend:
    import runpy; ns = runpy.run_path("/abs/models/SPT_CASCADE_COURTS/build.py"); result = ns["main"]()

Frame: +X east, +Y north, +Z up, metres; origin = vertex-mean centroid of way/270510065.
Objects stand on data/terrain.json under them (models/_sports/sportkit.py).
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
REFS = 0                    # no committable photos

OSM = sk.load_osm(HERE)
PAD = sk.ring_latlon(OSM[("way", 270510065)])
TENNIS = [sk.ring_latlon(OSM[("way", i)]) for i in (1123732211, 1123732212, 1123732213, 1123732214)]
# hoops: painted keys read off Esri World Imagery (view only); the UCalgary court-lines plan also
# shows four keys, two on the north edge and one on each long side (OSM hoops=3 is out of date)
HOOPS = [(51.0767421, -114.1377434), (51.0767405, -114.1371721), (51.0769107, -114.1375650), (51.0769107, -114.1373102)]
FENCE_H = 3.0               # [inferred: usual tennis fence]
NET_DARK = (0.16, 0.17, 0.18)


def nearest_edge(pts, p):
    """Closest point on a closed ring to p and the unit normal pointing into the ring."""
    best = None
    cx, cy = np.mean(pts, axis=0)
    for a, b in zip(pts, pts[1:] + pts[:1]):
        a, b = np.array(a), np.array(b)
        t = np.clip(np.dot(np.subtract(p, a), b - a) / np.dot(b - a, b - a), 0, 1)
        q = a + (b - a) * t
        if best is None or np.linalg.norm(q - p) < best[0]:
            n = np.array([-(b - a)[1], (b - a)[0]]) / np.linalg.norm(b - a)
            n = n if np.dot(n, (cx, cy) - q) > 0 else -n
            best = (np.linalg.norm(q - p), q, n)
    return best[1], best[2]


def hoop(S, q, n):
    """Basketball hoop: post 0.4 m inside the fence line at q, board 1.2 m in, rim at 3.05 m."""
    g = S.gz(*q)
    post = q + n * 0.4
    S.bar((*post, g - sk.SINK), (*post, g + 3.4), 0.14, "metal_light", sk.DARK, caps=(False, True))
    board = q + n * 1.2
    S.bar((*post, g + 3.25), (*board, g + 3.25), 0.08, "metal_light", sk.DARK)
    yaw = math.degrees(math.atan2(n[1], n[0])) + 90
    S.box((*board, g + 3.425), (1.8, 0.05, 1.05), yaw, "white", bottom=True)
    S.box((*(q + n * 1.5), g + 3.05), (0.45, 0.45, 0.03), yaw, "neutral", sk.ORANGE, bottom=True)


def net(S, court):
    """Tennis net across the middle of a court: posts 0.914 m outside the sidelines, 1.07 m tall."""
    pts = [np.array(S.xy(*p)) for p in court]
    e = [(pts[i], pts[(i + 1) % 4]) for i in range(4)]
    short = sorted(e, key=lambda ab: np.linalg.norm(ab[1] - ab[0]))[:2]
    m0, m1 = [(a + b) / 2 for a, b in short]
    c = (m0 + m1) / 2                                  # court centre
    across = (short[0][1] - short[0][0]) / np.linalg.norm(short[0][1] - short[0][0])
    half = np.linalg.norm(short[0][1] - short[0][0]) / 2 + 0.914
    a, b = c - across * half, c + across * half
    ga, gb = S.gz(*a), S.gz(*b)
    for p, g in ((a, ga), (b, gb)):
        S.bar((*p, g - sk.SINK), (*p, g + 1.07), 0.08, "metal_light", sk.DARK, caps=(False, True))
    S.panel([(*a, ga + 0.05), (*b, gb + 0.05), (*b, gb + 1.0), (*a, ga + 1.0)], "neutral", NET_DARK)
    S.panel([(*a, ga + 1.0), (*b, gb + 1.0), (*b, gb + 1.07), (*a, ga + 1.07)], "white")


def build():
    S = sk.Site(*sk.centroid(PAD))
    pad = [S.xy(*p) for p in PAD]
    S.fence(pad, FENCE_H, step=5.0, rails=(1.0, 0.5))
    for court in TENNIS:
        net(S, court)
    for p in HOOPS:
        hoop(S, *nearest_edge(pad, S.xy(*p)))
    return S


def main(render=True):
    S = build()
    cams = {"overview": (((-55.0, -75.0, 45.0), (0.0, 0.0, 0.0), 35.0), (960, 640))}
    return sk.run(CODE, OUT, S, 4.0, REFS, "Cascade Athletic Courts", "way/270510065", cams, render,
                  osm_ways={"tennis": [f"way/{i}" for i in (1123732211, 1123732212, 1123732213, 1123732214)]})


if __name__ == "__main__":
    main()
