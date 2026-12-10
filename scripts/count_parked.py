"""Cars parked in each surface car park on the City's aerial photos -> data/parking_seen.json (2026), data/parking_seen_years/<year>.json.

Usage: python3 scripts/count_parked.py [YEAR ...]   (default 2026; needs ultralytics and a GPU or patience; run scripts/fetch_parking.py after it)

The photos (PHOTOS): the City of Calgary's 2026 aerial (EagleView Pictometry, 7.5 cm, taken 16-18 Sep 2026, a Wednesday to Friday of fall
term) and its yearly orthophotos of 2015-2025 (10 cm, 7.5 cm in 2025), all flown in May to August, outside fall and winter term, of
2006-2014 (25-30 cm, flown in September and October, in fall term) and of 1995 (15 cm, greyscale, May and July). The 1997-2005 ones
(40-50 cm) are too coarse: on Lot 10 of 1997 the counter found no car among hundreds; the 2005 and 2013 flood ones miss campus. Each
read as zoom-20 web tiles (about 9.4 cm a pixel here). Free to view, not to redistribute: tiles are cached in gitignored data/ref, and only
the counted cars are kept. The counter: Ultralytics YOLO11x-OBB trained on DOTA v1 (aerial photos), whose "small vehicle" and "large
vehicle" boxes are taken as cars. Checked by eye on Lots 10, 11 and 32: it finds nearly every car at full resolution and conf 0.15;
at half resolution it missed about half, mostly dark cars. Photos coarser than SHARPEN_OVER are sharpened first.
On photos before today's lots were laid out, an OSM outline may cover a field or a building: few or no cars there need not mean empty.

Per OSM outline of a surface lot in data/parking.json, kept in world metres (x east, z south, scripts/build_layout.py):
- cars: every box inside the outline at least car-sized (MIN_LONG by MIN_SHORT), as FIELDS
- fragments: smaller boxes, mostly a car cut by a tile edge or a shadow; not counted, kept for the record
- outline: the outline's outer ring
The hour is not on record: on the 2026 photo shadows point about north, so near solar noon. That guess sits apart in "time".
A yearly orthophoto is a mosaic of several flight days; the day over campus is from the City's Aerial_Photography_Centre_Points layer
(frames up to 2021) or Esri World Imagery Wayback's metadata (2024), and null where neither says.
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
WEIGHTS = DATA / "ref" / "yolo11x-obb.pt"
SERVICES = "https://tiles.arcgis.com/tiles/AVP60cs0Q9PEA8rH/arcgis/rest/services/"
CENTRES = "https://data.calgary.ca/ (Aerial_Photography_Centre_Points)"
WAYBACK = "https://livingatlas.arcgis.com/wayback/"
# taken: the flight days the City lists for the whole photo; campus: the day over campus, and what says so
PHOTOS = {
    "1995": {"taken": ["1995-05-04", "1995-05-11", "1995-07-12"], "campus": None, "resolution": 0.15},
    "2006": {"taken": ["2006-09-24"], "campus": None, "resolution": 0.30},
    "2007": {"taken": ["2007-10-13", "2007-10-14"], "campus": None, "resolution": 0.30},
    "2008": {"taken": ["2008-10-09", "2008-10-11"], "campus": None, "resolution": 0.30},
    "2010": {"taken": ["2010-09-23", "2010-09-28"], "campus": None, "resolution": 0.30},  # some day from 23 to 28
    "2011": {"taken": ["2011-09-27", "2011-09-30"], "campus": None, "resolution": 0.25},
    "2012": {"taken": ["2012-09-23"], "campus": None, "resolution": 0.25},
    "2013": {"taken": ["2013-09-12"], "campus": None, "resolution": 0.25},
    "2014": {"taken": ["2014-10-02", "2014-10-04"], "campus": None, "resolution": 0.25},  # some day from 2 to 4
    "2015": {"taken": ["2015-05-22"], "campus": "2015-05-22", "campusFrom": CENTRES, "resolution": 0.10},
    "2016": {"taken": ["2016-05-01", "2016-06-05"], "campus": "2016-05-01", "campusFrom": CENTRES, "resolution": 0.10},
    "2017": {"taken": ["2017-05-28", "2017-06-12"], "campus": "2017-05-30", "campusFrom": CENTRES, "resolution": 0.10},
    "2018": {"taken": ["2018-05-13", "2018-05-15"], "campus": "2018-05-15", "campusFrom": CENTRES, "resolution": 0.10},
    "2019": {"taken": ["2019-05-27", "2019-05-28", "2019-06-12"], "campus": "2019-05-27", "campusFrom": CENTRES, "resolution": 0.10},
    "2020": {"taken": ["2020-05-28", "2020-05-30", "2020-06-10"], "campus": "2020-05-28", "campusFrom": CENTRES, "resolution": 0.10},
    "2021": {"taken": ["2021-05-30", "2021-05-31", "2021-06-11"], "campus": "2021-05-30", "campusFrom": CENTRES, "resolution": 0.10},
    "2022": {"taken": ["2022-07-11", "2022-07-12", "2022-07-15", "2022-08-01"], "campus": None, "resolution": 0.10},
    "2023": {"taken": ["2023-06-26", "2023-06-29", "2023-08-14", "2023-09-16"], "campus": None, "resolution": 0.10},
    "2024": {"taken": ["2024-06-11", "2024-06-20", "2024-07-20", "2024-08-29"], "campus": "2024-08-29", "campusFrom": WAYBACK, "resolution": 0.10},
    "2025": {"taken": ["2025-07-01", "2025-07-08", "2025-08-12"], "campus": None, "resolution": 0.075},
    "2026": {"taken": ["2026-09-16", "2026-09-18"], "campus": None, "resolution": 0.075},
}
Z, TILE, CROP, OVERLAP, CONF = 20, 256, 1024, 128, 0.15
MIN_LONG, MIN_SHORT, SAME = 3.0, 1.4, 1.2  # m: smallest car box; two boxes closer than SAME are one car
# Photos coarser than this (m a pixel) are sharpened first: on the 0.25 m 2013 photo of Lot 10 the counter found no car without it, 296
# of about 300 with it
SHARPEN_OVER, SHARPEN = 0.12, {"unsharpMask": {"radius": 3, "percent": 200, "threshold": 2}, "contrast": 1.4}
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


def service(year):
    return SERVICES + ("Pictometry_Calgary_Web_2026" if year == "2026" else f"Calgary_Orthophoto_Web_{year}") + "/MapServer"


def tiles(year):
    return DATA / "ref" / ("pictometry_2026" if year == "2026" else f"orthophoto_{year}") / f"z{Z}"


def tile(year, t):
    x, y = t
    path = tiles(year) / str(y) / f"{x}.jpg"
    if not path.exists():
        path.parent.mkdir(parents=True, exist_ok=True)
        for tries in range(3, 0, -1):  # the tile service times out or drops the connection now and then
            try:
                path.write_bytes(urllib.request.urlopen(f"{service(year)}/tile/{Z}/{y}/{x}", timeout=60).read())
                break
            except OSError:  # timeouts, URLError and dropped TLS
                if tries == 1:
                    raise
    return path.read_bytes()


def mosaic(year, bounds):
    """The photo over a lat/lon bounds dict: (PIL image, pixel x, y of its top left)."""
    from PIL import Image
    x0, y0 = (int(v // TILE) for v in pixel(bounds["maxlat"], bounds["minlon"]))
    x1, y1 = (int(v // TILE) for v in pixel(bounds["minlat"], bounds["maxlon"]))
    image = Image.new("RGB", ((x1 - x0 + 1) * TILE, (y1 - y0 + 1) * TILE))
    ts = [(x, y) for x in range(x0, x1 + 1) for y in range(y0, y1 + 1)]
    with ThreadPoolExecutor(8) as pool:
        for (x, y), raw in zip(ts, pool.map(lambda t: tile(year, t), ts)):
            image.paste(Image.open(io.BytesIO(raw)).convert("RGB"), ((x - x0) * TILE, (y - y0) * TILE))
    return image, x0 * TILE, y0 * TILE


def count(model, year, element):
    """{"cars", "fragments", "outline"} for one OSM outline on the photo of `year`."""
    from PIL import Image, ImageDraw
    ground = shape(element)
    image, ox, oy = mosaic(year, element["bounds"])
    # black out all but the lot, as in the by-eye check
    mask = Image.new("L", image.size, 0)
    for part in getattr(ground, "geoms", [ground]):
        ImageDraw.Draw(mask).polygon([(x - ox, y - oy) for x, y in (pixel(*to_latlon(wx, wz)) for wx, wz in part.exterior.coords)], fill=255)
    image = Image.composite(image, Image.new("RGB", image.size), mask)
    if PHOTOS[year]["resolution"] > SHARPEN_OVER:
        from PIL import ImageEnhance, ImageFilter
        u = SHARPEN["unsharpMask"]
        image = ImageEnhance.Contrast(image.filter(ImageFilter.UnsharpMask(u["radius"], u["percent"], u["threshold"]))).enhance(SHARPEN["contrast"])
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


def doc(year, seen):
    """The output file of one photo: its counts by OSM id and all that says how they were made."""
    url, info = service(year), PHOTOS[year]
    city = "The City of Calgary, EagleView (Pictometry)" if year == "2026" else "The City of Calgary"
    photo = {"what": url.split("/")[-2], **info, "zoom": Z, "url": url, "copyright": city}
    return {
        "formatVersion": 1,
        "photo": photo,
        "counter": {"model": "yolo11x-obb", "trained": "DOTA v1", "classes": ["small vehicle", "large vehicle"], "conf": CONF,
                    "crop": CROP, "overlap": OVERLAP, "minLong": MIN_LONG, "minShort": MIN_SHORT, "same": SAME,
                    **({"sharpened": SHARPEN} if info["resolution"] > SHARPEN_OVER else {})},
        "time": {"guess": "around midday", "why": "shadows point about north"} if year == "2026" else {"guess": None, "why": "not on record"},
        "fields": FIELDS,
        "credits": [
            {"what": f"Aerial photo{' of September' if year == '2026' else ''} {year} the parked cars were counted on", "source": city, "url": url},
            {"what": "Car detector that counted them (YOLO11x-OBB, DOTA v1)", "source": "Ultralytics (AGPL-3.0)", "url": "https://docs.ultralytics.com/tasks/obb/"},
            *([{"what": f"Day the {year} photo was flown over campus", "source": "The City of Calgary" if info["campusFrom"] == CENTRES else "Esri World Imagery Wayback",
                "url": info["campusFrom"]}] if info.get("campusFrom") else [])],
        "lots": seen,
    }


def out(year):
    return DATA / "parking_seen.json" if year == "2026" else DATA / "parking_seen_years" / f"{year}.json"


def main(years):
    from ultralytics import YOLO
    lots = json.loads((DATA / "parking.json").read_text())["lots"]
    ids = sorted({o["id"] for l in lots for o in l["osm"] if o["tags"].get("parking", "surface") in SURFACE and o["area"]})
    query = "".join(f"{i.split('/')[0]}({i.split('/')[1]});" for i in ids)
    elements = {f"{e['type']}/{e['id']}": e for e in overpass(f"[out:json][timeout:90];({query});out geom;")}
    WEIGHTS.parent.mkdir(parents=True, exist_ok=True)
    model = YOLO(str(WEIGHTS))  # downloads the weights there on first run
    for year in years:
        seen = {}
        for i in ids:
            seen[i] = count(model, year, elements[i])
            print(f"{year} {i:20} {len(seen[i]['cars']):4} cars {len(seen[i]['fragments']):3} fragments")
        out(year).parent.mkdir(exist_ok=True)
        out(year).write_text(json.dumps(doc(year, seen), separators=(",", ":")) + "\n")
        print(f"{year}: {sum(len(s['cars']) for s in seen.values())} cars in {len(seen)} outlines")


if __name__ == "__main__":
    main(sys.argv[1:] or ["2026"])
