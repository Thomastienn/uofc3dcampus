"""Roof-level zones of URC (run with system python3 + shapely, paste the output into build.py ZONES).
Tops are m above the main entrance floor (LiDAR DSM 6 m cell medians minus 0.3 m, see REFS.md)."""
import json
import os
import sys

from shapely.geometry import Polygon, box
from shapely.geometry.polygon import orient

O = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "plans", "outlines.json")))
OSM = Polygon(O["osm_footprint"][:-1])
MAIN = Polygon([(-51.5, 51.0), (-52.0, -4.4), (-48.5, -4.4), (-21.0, -3.9), (-21.0, 2.3), (-17.8, 2.3),
                (-17.8, 0.0), (-8.4, 0.0), (-8.4, -9.0), (1.8, -9.0), (1.8, -11.8), (12.2, -11.8),
                (12.2, -9.0), (17.6, -9.0), (21.5, -8.9), (21.5, -7.5), (40.4, -7.5), (40.4, -14.2),
                (45.2, -14.2), (45.2, -12.4), (68.2, -12.3), (68.2, 33.4), (44.5, 33.4), (44.5, 38.9),
                (20.6, 38.9), (20.6, 45.8), (-21.0, 45.8), (-21.0, 51.0)]).buffer(0.3, join_style=2).intersection(OSM)
SHED = Polygon([(-48.5, -4.4), (-48.4, -27.7), (-56.8, -27.5), (-56.9, -7.1), (-51.2, -7.1), (-51.1, -4.5)])
SHED = SHED.buffer(0.3, join_style=2).intersection(OSM).difference(MAIN)
SHED = SHED.buffer(-0.4, join_style=2).buffer(0.4, join_style=2)          # drop sliver edges
ANNEX = OSM.difference(MAIN).difference(SHED).buffer(-0.4, join_style=2).buffer(0.4, join_style=2)
# (area, x0, x1, y0, y1, top, kind); later rows win. kind: "" roof, "glass" glazed atrium roof
R = [(MAIN, -99, 99, -99, 99, 16.0, ""),
     (MAIN, -52, -27, -10, 24.5, 17.3, ""), (MAIN, -52, -27, 24.5, 34, 18.5, "glass"),
     (MAIN, -27, -21, -10, 34, 19.1, ""), (MAIN, -52, -21, 34, 52, 21.2, ""),
     (MAIN, -48, -21, 14, 24.5, 21.9, ""),
     (MAIN, -21, 21, 28, 46, 21.2, ""), (MAIN, -21, 15, 22, 28, 17.9, "glass"),
     (MAIN, 12, 45, -15, 15, 17.3, ""), (MAIN, 15, 45, 15, 22, 19.0, "glass"),
     (MAIN, 15, 45, 22, 39, 21.2, ""), (MAIN, 12.5, 41, 3, 15, 21.8, ""),
     (MAIN, 41, 68.5, -6, 7.5, 21.9, ""), (MAIN, 40, 68.5, -15, -6, 17.7, ""),
     (MAIN, 45, 68.5, 7.5, 18, 18.4, "glass"), (MAIN, 45, 68.5, 18, 34, 21.2, ""),
     (MAIN, -17.8, -8.4, -9, 0, 8.4, ""),
     (SHED, -99, 99, -99, 99, 4.8, ""),
     (ANNEX, -99, 99, -99, 99, 5.7, ""), (ANNEX, -20, -8.4, -16, -3, 8.4, ""),
     (ANNEX, -8.4, 17.7, -16, -9, 7.5, ""), (ANNEX, -14, -4.1, -23.4, -16, 6.6, "")]
cur = {}
for i, (area, x0, x1, y0, y1, top, kind) in enumerate(R):
    p = area.intersection(box(x0, y0, x1, y1))
    for j in list(cur):                       # carve this rect out of earlier zones of the same area
        cur[j] = (cur[j][0].difference(p), *cur[j][1:])
    cur[i] = (p, top, kind)
Z = []
for p, top, kind in cur.values():
    for g in getattr(p, "geoms", [p]):
        if g.geom_type != "Polygon" or g.area < 0.5:
            continue
        if g.interiors:
            print("HOLE", top, file=sys.stderr)
        g = orient(g.simplify(0.05), 1.0)
        pts = [(round(x, 2), round(y, 2)) for x, y in list(g.exterior.coords)[:-1]]
        ins = g.buffer(-0.8).envelope if kind else None
        sk = [(round(x, 1), round(y, 1)) for x, y in list(ins.exterior.coords)[:-1]] if ins and not ins.is_empty else None
        Z.append((top, kind, pts, sk))
print("ZONES = [")
for z in Z:
    print(f"    {z!r},")
print("]")
print(len(Z), "zones", file=sys.stderr)
