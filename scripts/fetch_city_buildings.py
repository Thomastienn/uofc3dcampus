"""Every building of Calgary round campus, as plain boxes with a roof -> data/images/city_buildings.bin (viewer map/ground/city/houses.ts, High).

Usage: python3 scripts/fetch_city_buildings.py   (the City's rows are kept in local/city_buildings/; needs shapely)

Source: City of Calgary open data "3D Buildings - Citywide" (cchr-krqg), from aerial LiDAR of 2018 and 2020, Open Government Licence - City of
Calgary. Left out: what stands where models/_surroundings or the campus models do (FOOT), and sheds under MIN_AREA.
A building that fills too little of its box is cut in two, and so on, each piece with the height of its own roof. Pitched: a house-sized
roof 0.8 to 5 m higher at its top than at its eaves.
Writes little-endian records of 12 bytes, in blocks of BLOCK m, the largest building first in each: int16 x, z (quarter metres from the viewer's origin,
build_layout.py), uint16 length, width, height at the eaves (dm), uint8 angle (of 256 to half a turn, from east toward south), uint8 roof (dm the
ridge stands over the eaves, 0 flat).
"""

import gzip
import json
import math
import struct
import time
import urllib.parse
import urllib.request
from concurrent.futures import ProcessPoolExecutor, ThreadPoolExecutor
from pathlib import Path

from shapely import wkt
from shapely.affinity import rotate
from shapely.geometry import Polygon, box
from shapely.ops import polygonize, unary_union

from build_layout import EARTH_R, LAT0, LON0
from fetch_surroundings import FOOT

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "data" / "images" / "city_buildings.bin"
RAW = ROOT / "local" / "city_buildings"
CITY = "https://data.calgary.ca/resource/cchr-krqg.json"
RECT = (-6679, -6730, 13358, 13393)  # viewer SAT_FAR_RECT: the land the aerial shows
# the same in the City's 3TM metres, a little wider
WHERE = "stage != 'CHANGED' and footprint_area >= {} and rooftop_elev_x between -15900 and -2300 and rooftop_elev_y between 5653200 and 5667000"
MIN_AREA, PAGE, BLOCK = 40, 10000, 1500
FULL, SMALL = 0.8, 220  # cut a box less full than this and larger than this, m2
K = math.radians(1) * EARTH_R


def page(i):
    f = RAW / f"{i:03}.json.gz"
    if not f.exists():
        q = {"$select": "struct_id,polygon,grd_elev_min_z", "$where": WHERE.format(MIN_AREA), "$order": "struct_id", "$limit": PAGE, "$offset": i * PAGE}
        req = urllib.request.Request(CITY + "?" + urllib.parse.urlencode(q), headers={"User-Agent": "campus-viewer", "Accept-Encoding": "gzip"})
        for attempt in range(4):
            try:
                with urllib.request.urlopen(req, timeout=300) as r:
                    raw = r.read()
                    raw = raw if r.headers.get("Content-Encoding") == "gzip" else gzip.compress(raw)
                json.loads(gzip.decompress(raw))
                break
            except (OSError, ValueError):
                if attempt == 3:
                    raise
                time.sleep(5 * (attempt + 1))
        f.write_bytes(raw)
    return f


def boxed(shape):
    """(long side, short side, angle, centre, fullness) of the smallest box round shape."""
    r = shape.minimum_rotated_rectangle
    if not isinstance(r, Polygon):
        return None
    p = list(r.exterior.coords)
    a, b = math.dist(p[0], p[1]), math.dist(p[1], p[2])
    (x0, y0), (x1, y1) = (p[0], p[1]) if a >= b else (p[1], p[2])
    return max(a, b), min(a, b), math.atan2(y1 - y0, x1 - x0) % math.pi, (r.centroid.x, r.centroid.y), shape.area / max(r.area, 1e-6)


def pieces(shape, deep=0):
    """shape in parts that fill their boxes well."""
    at = boxed(shape)
    if not at or at[4] >= FULL or at[0] * at[1] < SMALL or deep > 3:
        return [shape]
    long, short, angle, c, _ = at
    flat, best = rotate(shape, -angle, origin=c, use_radians=True), None
    x0, y0, x1, y1 = flat.bounds
    for t in (0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8):
        x, y = x0 + t * (x1 - x0), y0 + t * (y1 - y0)
        for one, two in ((box(x0, y0, x, y1), box(x, y0, x1, y1)), (box(x0, y0, x1, y), box(x0, y, x1, y1))):
            halves = [flat.intersection(h) for h in (one, two)]
            waste = sum(h.envelope.area for h in halves)
            if best is None or waste < best[0]:
                best = (waste, halves)
    out = []
    for h in best[1]:
        for g in getattr(h, "geoms", [h]):
            if isinstance(g, Polygon) and g.area > 15:
                out += pieces(rotate(g, angle, origin=c, use_radians=True), deep + 1)
    return out or [shape]


def boxes(row):
    """The records of one building: (x, z, long, short, eaves, angle, pitch) in metres and radians."""
    ground, faces, lines = float(row["grd_elev_min_z"]), [], []
    for g in getattr(wkt.loads(row["polygon"]), "geoms", ()):
        edges = [[((lon - LON0) * K * math.cos(math.radians(LAT0)), -(lat - LAT0) * K, z) for lon, lat, z in e.coords] for e in getattr(g, "geoms", [g])]
        zs = [p[2] for e in edges for p in e]
        for f in polygonize([[p[:2] for p in e] for e in edges]):
            faces.append((f, sum(zs) / len(zs), min(zs), max(zs)))
    if not faces:
        return []
    whole = unary_union([f.buffer(0.05) for f, *_ in faces])
    out = []
    for part in [q for g in getattr(whole, "geoms", [whole]) if g.area > 15 for q in pieces(Polygon(g.exterior))]:
        at = boxed(part)
        under = [f for f in faces if part.contains(f[0].representative_point())] or faces
        area = sum(f[0].area for f in under)
        low, top = min(f[2] for f in under), max(f[3] for f in under)
        if not at:
            continue
        pitched = at[0] * at[1] < 450 and 0.8 <= top - low <= 5
        eaves = low if pitched else sum(f[0].area * f[1] for f in under) / area
        if eaves - ground > 1.5:
            out.append((*at[3], at[0], at[1], eaves - ground, at[2], top - low if pitched else 0))
    return out


def read(f):
    return [b for row in json.loads(gzip.decompress(f.read_bytes())) for b in boxes(row)]


def main():
    RAW.mkdir(parents=True, exist_ok=True)
    q = urllib.parse.urlencode({"$select": "count(*)", "$where": WHERE.format(MIN_AREA)})
    n = int(json.load(urllib.request.urlopen(urllib.request.Request(f"{CITY}?{q}", headers={"User-Agent": "campus-viewer"}), timeout=120))[0]["count"])
    with ThreadPoolExecutor(3) as net:
        files = list(net.map(page, range(math.ceil(n / PAGE))))
    print(n, "buildings", sum(f.stat().st_size for f in files) // 2**20, "MB", flush=True)
    with ProcessPoolExecutor(6) as cpu:
        every = [b for part in cpu.map(read, files) for b in part]
    x0, z0, w, d = FOOT
    inside = [b for b in every if RECT[0] < b[0] < RECT[0] + RECT[2] and RECT[1] < b[1] < RECT[1] + RECT[3] and not (x0 < b[0] < x0 + w and z0 < b[1] < z0 + d)]
    assert len(inside) > 100000, f"only {len(inside)}: the source changed"
    inside.sort(key=lambda b: (b[1] // BLOCK, b[0] // BLOCK, -max(b[2], b[4] + b[6])))
    OUT.write_bytes(b"".join(struct.pack("<hhHHHBB", round(x * 4), round(z * 4), round(a * 10), round(b * 10), round(h * 10), round(t / math.pi * 256) % 256, min(round(r * 10), 255))
                             for x, z, a, b, h, t, r in inside))
    print("wrote", len(inside), "boxes,", sum(b[6] > 0 for b in inside), "pitched, tallest", round(max(b[4] for b in inside)), "m,", OUT.stat().st_size // 1000, "KB")


if __name__ == "__main__":
    main()
