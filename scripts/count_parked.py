"""Cars parked in each surface car park on an aerial photo -> data/parking_seen.json.

Usage: python3 scripts/count_parked.py   (needs ultralytics and a GPU or patience; run scripts/fetch_parking.py after it)

The photo: the City of Calgary's 2026 aerial (EagleView Pictometry, 7.5 cm, taken 16-18 Sep 2026, a Wednesday to Friday of fall term),
read as zoom-20 web tiles (about 9.4 cm a pixel here). Free to view, not to redistribute: tiles are cached in gitignored data/ref, and only
the counted cars are kept. The counter: Ultralytics YOLO11x-OBB trained on DOTA v1 (aerial photos), whose "small vehicle" and "large
vehicle" boxes are taken as cars. Checked by eye on Lots 10, 11 and 32: it finds nearly every car at full resolution and conf 0.15;
at half resolution it missed about half, mostly dark cars.

Per OSM outline of a surface lot in data/parking.json, kept in world metres (x east, z south, scripts/build_layout.py):
- cars: every box inside the outline at least car-sized (MIN_LONG by MIN_SHORT), as FIELDS
- fragments: smaller boxes, mostly a car cut by a tile edge or a shadow; not counted, kept for the record
- outline: the outline's outer ring
The hour is not on record: shadows point about north, so near solar noon. That guess sits apart in "time".
"""

import io
import json
import math
import sys
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

from shapely.geometry import Point

sys.path.insert(0, str(Path(__file__).resolve().parent))
from build_layout import to_world  # noqa: E402
from fetch_osm import overpass  # noqa: E402
from fetch_parking import shape  # noqa: E402
from fetch_satellite import to_latlon  # noqa: E402

DATA = Path(__file__).resolve().parent.parent / "data"
TILES = DATA / "ref" / "pictometry_2026" / "z20"
WEIGHTS = DATA / "ref" / "yolo11x-obb.pt"
SERVICE = "https://tiles.arcgis.com/tiles/AVP60cs0Q9PEA8rH/arcgis/rest/services/Pictometry_Calgary_Web_2026/MapServer"
Z, TILE, CROP, OVERLAP, CONF = 20, 256, 1024, 128, 0.15
MIN_LONG, MIN_SHORT, SAME = 3.0, 1.4, 1.2  # m: smallest car box; two boxes closer than SAME are one car
FIELDS = ["x", "z", "heading", "length", "width", "conf", "large"]  # heading: degrees of the long side from east, clockwise (z is south)
SURFACE = ("surface", "street_side")


def pixel(lat, lon):
    """Web Mercator pixel (x right, y down) of a point at zoom Z."""
    n = TILE * 2 ** Z
    s = math.sin(math.radians(lat))
    return (lon + 180) / 360 * n, (0.5 - math.log((1 + s) / (1 - s)) / (4 * math.pi)) * n


def latlon(x, y):
    """Inverse of pixel()."""
    n = TILE * 2 ** Z
    return math.degrees(math.atan(math.sinh(math.pi * (1 - 2 * y / n)))), x / n * 360 - 180


def metres_per_pixel(lat):
    return 2 * math.pi * 6378137 * math.cos(math.radians(lat)) / (TILE * 2 ** Z)


def box(cx, cy, w, h, rad, mpp):
    """A detector box in pixels -> (heading deg in [0, 180), long m, short m), the heading along the long side."""
    deg = math.degrees(rad) + (90 if h > w else 0)
    return round(deg % 180, 1), max(w, h) * mpp, min(w, h) * mpp


def keep(boxes, same=SAME):
    """Boxes [x, z, ..., conf, ...] (conf at index 5), strongest first, less any whose centre is within `same` m of a stronger one."""
    kept = []
    for b in sorted(boxes, key=lambda b: -b[5]):
        if all((b[0] - k[0]) ** 2 + (b[1] - k[1]) ** 2 > same ** 2 for k in kept):
            kept.append(b)
    return kept


def tile(t):
    x, y = t
    path = TILES / str(y) / f"{x}.jpg"
    if not path.exists():
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_bytes(urllib.request.urlopen(f"{SERVICE}/tile/{Z}/{y}/{x}", timeout=60).read())
    return path.read_bytes()


def mosaic(bounds):
    """The photo over a lat/lon bounds dict: (PIL image, pixel x, y of its top left)."""
    from PIL import Image
    x0, y0 = (int(v // TILE) for v in pixel(bounds["maxlat"], bounds["minlon"]))
    x1, y1 = (int(v // TILE) for v in pixel(bounds["minlat"], bounds["maxlon"]))
    image = Image.new("RGB", ((x1 - x0 + 1) * TILE, (y1 - y0 + 1) * TILE))
    ts = [(x, y) for x in range(x0, x1 + 1) for y in range(y0, y1 + 1)]
    with ThreadPoolExecutor(8) as pool:
        for (x, y), raw in zip(ts, pool.map(tile, ts)):
            image.paste(Image.open(io.BytesIO(raw)).convert("RGB"), ((x - x0) * TILE, (y - y0) * TILE))
    return image, x0 * TILE, y0 * TILE


def count(model, element):
    """{"cars", "fragments", "outline"} for one OSM outline."""
    from PIL import Image, ImageDraw
    ground = shape(element)
    image, ox, oy = mosaic(element["bounds"])
    # black out all but the lot, as in the by-eye check
    mask = Image.new("L", image.size, 0)
    for part in getattr(ground, "geoms", [ground]):
        ImageDraw.Draw(mask).polygon([(x - ox, y - oy) for x, y in (pixel(*to_latlon(wx, wz)) for wx, wz in part.exterior.coords)], fill=255)
    image = Image.composite(image, Image.new("RGB", image.size), mask)
    mpp = metres_per_pixel((element["bounds"]["minlat"] + element["bounds"]["maxlat"]) / 2)
    vehicles = {k for k, v in model.names.items() if v in ("small vehicle", "large vehicle")}
    found = []
    for cy in range(0, max(1, image.height - OVERLAP), CROP - OVERLAP):
        for cx in range(0, max(1, image.width - OVERLAP), CROP - OVERLAP):
            obb = model.predict(image.crop((cx, cy, cx + CROP, cy + CROP)), imgsz=CROP, conf=CONF, verbose=False)[0].obb
            for conf, cls, (x, y, w, h, rad) in zip(obb.conf.tolist(), obb.cls.tolist(), obb.xywhr.tolist()):
                if int(cls) not in vehicles:
                    continue
                (wx, wz), = to_world([latlon(ox + cx + x, oy + cy + y)])
                if not ground.contains(Point(wx, wz)):
                    continue
                heading, long, short = box(x, y, w, h, rad, mpp)
                found.append([round(float(wx), 1), round(float(wz), 1), heading, round(long, 1), round(short, 1), round(conf, 2),
                              int(model.names[int(cls)] == "large vehicle")])
    found = keep(found)
    big = [b for b in found if b[3] >= MIN_LONG and b[4] >= MIN_SHORT]
    outer = ground.geoms[0] if ground.geom_type == "MultiPolygon" else ground
    return {"cars": big, "fragments": [b for b in found if b not in big],
            "outline": [[round(x, 1), round(z, 1)] for x, z in outer.exterior.coords[:-1]]}


def main():
    from ultralytics import YOLO
    lots = json.loads((DATA / "parking.json").read_text())["lots"]
    ids = sorted({o["id"] for l in lots for o in l["osm"] if o["tags"].get("parking", "surface") in SURFACE and o["area"]})
    query = "".join(f"{i.split('/')[0]}({i.split('/')[1]});" for i in ids)
    elements = {f"{e['type']}/{e['id']}": e for e in overpass(f"[out:json][timeout:90];({query});out geom;")}
    WEIGHTS.parent.mkdir(parents=True, exist_ok=True)
    model = YOLO(str(WEIGHTS))  # downloads the weights there on first run
    seen = {}
    for i in ids:
        seen[i] = count(model, elements[i])
        print(f"{i:20} {len(seen[i]['cars']):4} cars {len(seen[i]['fragments']):3} fragments")
    doc = {
        "formatVersion": 1,
        "photo": {"what": "Pictometry_Calgary_Web_2026", "taken": ["2026-09-16", "2026-09-18"], "resolution": 0.075, "zoom": Z, "url": SERVICE,
                  "copyright": "The City of Calgary, EagleView (Pictometry)"},
        "counter": {"model": "yolo11x-obb", "trained": "DOTA v1", "classes": ["small vehicle", "large vehicle"], "conf": CONF,
                    "crop": CROP, "overlap": OVERLAP, "minLong": MIN_LONG, "minShort": MIN_SHORT, "same": SAME},
        "time": {"guess": "around midday", "why": "shadows point about north"},
        "fields": FIELDS,
        "credits": [
            {"what": "Aerial photo of September 2026 the parked cars were counted on", "source": "The City of Calgary, EagleView (Pictometry)", "url": SERVICE},
            {"what": "Car detector that counted them (YOLO11x-OBB, DOTA v1)", "source": "Ultralytics (AGPL-3.0)", "url": "https://docs.ultralytics.com/tasks/obb/"}],
        "lots": seen,
    }
    (DATA / "parking_seen.json").write_text(json.dumps(doc, separators=(",", ":")) + "\n")
    print(f"{sum(len(s['cars']) for s in seen.values())} cars in {len(seen)} outlines")


if __name__ == "__main__":
    main()
