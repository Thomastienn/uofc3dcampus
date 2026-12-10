"""OSM entrance nodes near a building, in its model frame, snapped to the nearest footprint edge.

    python3 models/_tools/osm_doors.py <CODE> [radius_m=30]

Source: data/osm_paths.json "entrances" (ODbL, (c) OpenStreetMap contributors; no node ids kept there).
Frame and projection as extract_plans.py: metres, +X east, +Y north, origin = outlines.json centroid_latlon.
Per node: model x, y; distance to the nearest edge (negative = inside); edge index i (ring a->b, CCW as mk.ring
returns it); u = metres from a along that edge; then all its tags. A node far off every edge (> 3 m) is likely
on a neighbour, a link or a staircase in the yard."""

import json
import math
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
KY = 110540.0  # m per degree latitude, as extract_plans.py


def ccw(ring):
    ring = [tuple(p) for p in ring[:-1]] if ring[0] == ring[-1] else [tuple(p) for p in ring]
    area = sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(ring, ring[1:] + ring[:1]))
    return ring if area > 0 else ring[::-1]


def snap(p, ring):
    """(distance, edge index, u along it) of the nearest edge; distance negative inside the ring."""
    best = None
    for i, a in enumerate(ring):
        b = ring[(i + 1) % len(ring)]
        dx, dy = b[0] - a[0], b[1] - a[1]
        L = math.hypot(dx, dy)
        t = max(0.0, min(L, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / L))
        d = math.hypot(a[0] + dx * t / L - p[0], a[1] + dy * t / L - p[1])
        if best is None or d < best[0]:
            best = (d, i, t)
    return (-best[0] if inside(p, ring) else best[0],) + best[1:]


def inside(p, ring):
    """Even-odd ray cast."""
    n = False
    for a, b in zip(ring, ring[1:] + ring[:1]):
        if (a[1] > p[1]) != (b[1] > p[1]) and p[0] < a[0] + (p[1] - a[1]) * (b[0] - a[0]) / (b[1] - a[1]):
            n = not n
    return n


def doors(code, radius=30.0):
    o = json.load(open(os.path.join(ROOT, "models", code, "refpack", "plans", "outlines.json")))
    lat0, lon0 = o["centroid_latlon"]
    kx = 111320.0 * math.cos(math.radians(lat0))
    ring = ccw(o["osm_footprint"])
    out = []
    for e in json.load(open(os.path.join(ROOT, "data", "osm_paths.json")))["entrances"]:
        lat, lon = e["at"]
        p = ((lon - lon0) * kx, (lat - lat0) * KY)
        d, i, u = snap(p, ring)
        if d <= radius:
            out.append((round(p[0], 1), round(p[1], 1), round(d, 1), i, round(u, 1), e["tags"]))
    return sorted(out, key=lambda r: abs(r[2]))


if __name__ == "__main__":
    sq = [(0, 0), (10, 0), (10, 10), (0, 10)]  # self-check
    assert snap((5, 1), sq) == (-1.0, 0, 5.0) and snap((5, -2), sq)[0] == 2.0 and snap((5, 700), sq)[0] > 0
    for r in doors(sys.argv[1], float(sys.argv[2]) if len(sys.argv) > 2 else 30.0):
        print(f"x {r[0]:7.1f} y {r[1]:7.1f}  d {r[2]:5.1f}  edge {r[3]:2d} u {r[4]:6.1f}  {json.dumps(r[5])}")
