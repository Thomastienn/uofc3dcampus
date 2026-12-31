"""Mark where the non-campus buildings around campus stand -> models/_surroundings/footprints.png.

Usage: python3 scripts/fetch_surroundings.py

Reads the terrain.json window, fetches OSM buildings via Overpass (cached in local/surroundings_osm.json), strictly
excludes all campus buildings (data/osm.json, models/*/meta.json, data/layout.json), and draws the rest white, WIDEN_M
wider, one pixel a metre. models/_surroundings/build.py takes Ultra's buildings there.
"""

import glob
import json
import math
import re
import time
import urllib.parse
import urllib.request
from pathlib import Path

from PIL import Image, ImageDraw
from shapely.geometry import Point, Polygon, box
from shapely.ops import unary_union

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "data"
MODELS = ROOT / "models"
LOCAL = ROOT / "local"
OUT = MODELS / "_surroundings" / "footprints.png"

LAT0, LON0, EARTH_R = 51.078, -114.13, 6371008.8
RAD = math.pi / 180.0
MX = RAD * EARTH_R * math.cos(LAT0 * RAD)
MY = RAD * EARTH_R

OVERPASS = [
    "https://overpass-api.de/api/interpreter",
    "https://overpass.kumi.systems/api/interpreter",
]
CAMPUS_BUFFER_M = 2.5
MIN_AREA_M2 = 18.0
WIDEN_M = 3.0  # roofs overhang their outline, and Ultra's fit is a little off
FOOT = (-1530, -1270, 2570, 3150)  # world x, z of the picture's north-west corner, its width and height in metres (build.py FOOT_X0, FOOT_Z0)


def project(lat: float, lon: float) -> tuple[float, float]:
    return (lon - LON0) * MX, -(lat - LAT0) * MY


def unproject(x: float, z: float) -> tuple[float, float]:
    return LAT0 - z / MY, LON0 + x / MX


def fetch_osm(lat_s: float, lon_w: float, lat_n: float, lon_e: float) -> dict:
    LOCAL.mkdir(parents=True, exist_ok=True)
    cache = LOCAL / "surroundings_osm.json"
    if cache.exists() and cache.stat().st_size > 10_000:
        return json.loads(cache.read_text())

    bbox = f"{lat_s:.6f},{lon_w:.6f},{lat_n:.6f},{lon_e:.6f}"
    query = f"[out:json][timeout:120];(way[\"building\"]({bbox});relation[\"building\"]({bbox}););out body;>;out skel qt;"
    body = urllib.parse.urlencode({"data": query}).encode()
    for url in OVERPASS:
        for attempt in range(3):
            try:
                print(f"Fetching OSM buildings from {url}...", flush=True)
                req = urllib.request.Request(url, data=body, headers={"User-Agent": "Mozilla/5.0 (compatible; python-urllib)"})
                with urllib.request.urlopen(req, timeout=130) as resp:
                    raw = resp.read()
                data = json.loads(raw)
                if data.get("remark"):  # a timeout comes with HTTP 200 and the elements found so far
                    raise RuntimeError(data["remark"])
                cache.write_bytes(raw)
                return data
            except Exception as err:
                print(f"  attempt {attempt + 1} failed: {err}", flush=True)
                time.sleep(3 * (attempt + 1))
    raise RuntimeError("Failed to fetch OSM buildings from Overpass")


def campus_exclusions():
    """Collect campus OSM IDs, buffered footprints, and modeled building centroids."""
    osm_ids: set[str] = set()
    polys: list[Polygon] = []
    centroids: list[Point] = []

    osm_json = json.loads((DATA / "osm.json").read_text())["buildings"]
    for b in osm_json.values():
        if b.get("osm"):
            osm_ids.update(re.findall(r"(?:way|relation)/\d+", str(b["osm"])))
        ring = b.get("ring")
        if ring and len(ring) >= 3:
            p = Polygon([project(lat, lon) for lat, lon in ring]).buffer(0)
            if not p.is_empty:
                polys.append(p.buffer(CAMPUS_BUFFER_M))

    for meta_path in glob.glob(str(MODELS / "*" / "meta.json")):
        m = json.loads(Path(meta_path).read_text())
        if m.get("osm"):
            osm_ids.update(re.findall(r"(?:way|relation)/\d+", str(m["osm"])))
        c = m.get("centroid_latlon")
        if c and len(c) == 2:
            centroids.append(Point(project(c[0], c[1])).buffer(4.0))

    layout = json.loads((DATA / "layout.json").read_text())["buildings"]
    for b in layout.values():
        cx, cz = b["center"]
        centroids.append(Point(cx, cz).buffer(4.0))

    excl_union = unary_union(polys) if polys else Polygon()
    centroid_union = unary_union(centroids) if centroids else Polygon()
    return osm_ids, excl_union, centroid_union


def stitch_rings(way_ids: list[int], ways_map: dict[int, list[int]]) -> list[list[int]]:
    segs = [list(ways_map[w]) for w in way_ids if w in ways_map and len(ways_map[w]) >= 2]
    rings: list[list[int]] = []
    while segs:
        cur = segs.pop(0)
        changed = True
        while changed and cur[0] != cur[-1]:
            changed = False
            for idx, s in enumerate(segs):
                if s[0] == cur[-1]:
                    cur.extend(s[1:])
                elif s[-1] == cur[-1]:
                    cur.extend(reversed(s[:-1]))
                elif s[-1] == cur[0]:
                    cur = s[:-1] + cur
                elif s[0] == cur[0]:
                    cur = list(reversed(s[1:])) + cur
                else:
                    continue
                segs.pop(idx)
                changed = True
                break
        if len(cur) >= 4 and cur[0] == cur[-1]:
            rings.append(cur)
    return rings


def draw(polys: list[Polygon]):
    x0, z0, w, h = FOOT
    im = Image.new("1", (w, h))
    pen = ImageDraw.Draw(im)
    for p in polys:
        pen.polygon([(x - x0, z - z0) for x, z in p.buffer(WIDEN_M).exterior.coords], fill=1)
    im.save(OUT, optimize=True)


def main():
    t = json.loads((DATA / "terrain.json").read_text())
    m = t["tin"]  # the bounds of the ground mesh
    x_min, z_min, x_max, z_max = m["x0"], m["z0"], m["x0"] + m["w"] * m["step"], m["z0"] + m["h"] * m["step"]
    # Keep small inset so buildings stay comfortably inside terrain edge fade
    clip_box = box(x_min + 25.0, z_min + 25.0, x_max - 25.0, z_max - 25.0)
    lat_n, lon_w = unproject(x_min, z_min)
    lat_s, lon_e = unproject(x_max, z_max)

    raw = fetch_osm(lat_s, lon_w, lat_n, lon_e)
    excl_ids, excl_union, centroid_union = campus_exclusions()

    nodes = {e["id"]: (e["lat"], e["lon"]) for e in raw["elements"] if e["type"] == "node"}
    ways = {e["id"]: e["nodes"] for e in raw["elements"] if e["type"] == "way" and "nodes" in e}

    candidates: list[tuple[str, dict, list[tuple[float, float]]]] = []
    for e in raw["elements"]:
        tags = e.get("tags") or {}
        if "building" not in tags or tags.get("building") in ("no", "roof", "bridge"):
            continue
        oid = f"{e['type']}/{e['id']}"
        if e["type"] == "way":
            nds = e.get("nodes", [])
            if len(nds) < 4 or nds[0] != nds[-1]:
                continue
            pts = [project(*nodes[n]) for n in nds[:-1] if n in nodes]
            if len(pts) >= 3:
                candidates.append((oid, tags, pts))
        elif e["type"] == "relation" and tags.get("type") == "multipolygon":
            outers = [m["ref"] for m in e.get("members", []) if m["type"] == "way" and m.get("role") in ("outer", "")]
            for ring in stitch_rings(outers, ways):
                pts = [project(*nodes[n]) for n in ring[:-1] if n in nodes]
                if len(pts) >= 3:
                    candidates.append((oid, tags, pts))

    buildings = []
    excluded = 0
    for oid, tags, pts in candidates:
        if oid in excl_ids:
            excluded += 1
            continue
        poly = Polygon(pts).buffer(0)
        if poly.is_empty or poly.geom_type != "Polygon" or poly.area < MIN_AREA_M2:
            continue
        if not clip_box.contains(poly.centroid):
            continue
        if poly.intersects(excl_union) or poly.intersects(centroid_union):
            excluded += 1
            continue
        buildings.append(poly)

    draw(buildings)
    print(f"Wrote {OUT.name}: {len(buildings)} surrounding buildings ({excluded} campus excluded)")


if __name__ == "__main__":
    main()
