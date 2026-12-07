"""Fetch OSM footprints + NRCan 1 m LiDAR heights for surrounding non-campus buildings.

Usage: python3 scripts/fetch_surroundings.py

Reads the terrain.json window, fetches OSM buildings via Overpass (cached in local/surroundings_osm.json),
samples NRCan HRDEM 1 m DSM - DTM for real building heights (cached in local/surroundings_dem.npz),
strictly excludes all campus buildings (data/osm.json, models/*/meta.json, data/layout.json), and writes
local/surroundings_buildings.json for models/_surroundings/build.py.
"""

import glob
import json
import math
import re
import time
import urllib.parse
import urllib.request
from pathlib import Path

import numpy as np
import rasterio
from rasterio.crs import CRS
from rasterio.enums import Resampling
from rasterio.transform import from_bounds
from rasterio.vrt import WarpedVRT
from shapely.geometry import Point, Polygon, box
from shapely.ops import unary_union

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "data"
MODELS = ROOT / "models"
LOCAL = ROOT / "local"

LAT0, LON0, EARTH_R = 51.078, -114.13, 6371008.8
RAD = math.pi / 180.0
MX = RAD * EARTH_R * math.cos(LAT0 * RAD)
MY = RAD * EARTH_R

DTM_URL = "/vsicurl/https://canelevation-dem.s3.ca-central-1.amazonaws.com/hrdem-mosaic-1m/3_3-mosaic-1m-dtm.tif"
DSM_URL = "/vsicurl/https://canelevation-dem.s3.ca-central-1.amazonaws.com/hrdem-mosaic-1m/3_3-mosaic-1m-dsm.tif"
OVERPASS = [
    "https://overpass-api.de/api/interpreter",
    "https://overpass.kumi.systems/api/interpreter",
]
CAMPUS_BUFFER_M = 2.5
MIN_AREA_M2 = 18.0
RESIDENTIAL = {"house", "detached", "semidetached_house", "terrace", "bungalow", "residential", "duplex", "townhouse", "cabin", "garage", "shed"}


def project(lat: float, lon: float) -> tuple[float, float]:
    return (lon - LON0) * MX, -(lat - LAT0) * MY


def unproject(x: float, z: float) -> tuple[float, float]:
    return LAT0 - z / MY, LON0 + x / MX


def terrain_sampler(t: dict):
    """Exact match to viewer/src/map/ground/terrain.ts y(x, z)."""
    step, nx, nz = t["step"], t["nx"], t["nz"]
    gx, gz = t["x0"] + step * 0.5, t["z0"] + step * 0.5
    heights = t["heights"]

    def h(i: int, j: int) -> float:
        return heights[j * nx + i] / 10.0

    def y(x: float, z: float) -> float:
        a = min(max((x - gx) / step, 0.0), nx - 1.0)
        b = min(max((z - gz) / step, 0.0), nz - 1.0)
        i, j = min(int(a), nx - 2), min(int(b), nz - 2)
        fu, fv = a - i, b - j
        h00, h11 = h(i, j), h(i + 1, j + 1)
        if fu >= fv:
            return h00 + fu * (h(i + 1, j) - h00) + fv * (h11 - h(i + 1, j))
        return h00 + fv * (h(i, j + 1) - h00) + fu * (h11 - h(i, j + 1))

    bounds = (gx, gz, gx + (nx - 1) * step, gz + (nz - 1) * step)
    return y, bounds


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
                req = urllib.request.Request(url, data=body, headers={"User-Agent": "campusfinder-surroundings/1.0"})
                with urllib.request.urlopen(req, timeout=130) as resp:
                    raw = resp.read()
                data = json.loads(raw)
                cache.write_bytes(raw)
                return data
            except Exception as err:
                print(f"  attempt {attempt + 1} failed: {err}", flush=True)
                time.sleep(3 * (attempt + 1))
    raise RuntimeError("Failed to fetch OSM buildings from Overpass")


def fetch_chm(bounds: tuple[float, float, float, float]) -> tuple[np.ndarray, float, float, float]:
    """Return 2 m Canopy/Building Height Model (DSM - DTM) aligned to terrain bounds."""
    cache = LOCAL / "surroundings_dem.npz"
    if cache.exists():
        z = np.load(cache)
        return z["chm"], float(z["x0"]), float(z["z0"]), float(z["res"])

    x_min, z_min, x_max, z_max = bounds
    res = 2.0
    lat_n, lon_w = unproject(x_min, z_min)
    lat_s, lon_e = unproject(x_max, z_max)
    w_px = int(math.ceil((x_max - x_min) / res))
    h_px = int(math.ceil((z_max - z_min) / res))
    dst_crs = CRS.from_epsg(4326)
    dst_tf = from_bounds(lon_w, lat_s, lon_e, lat_n, w_px, h_px)

    print(f"Reading NRCan 1 m DTM/DSM COGs ({w_px}x{h_px} @ {res} m)...", flush=True)
    with rasterio.Env(GDAL_DISABLE_READDIR_ON_OPEN="EMPTY_DIR", CPL_VSIL_CURL_ALLOWED_EXTENSIONS=".tif"):
        with rasterio.open(DTM_URL) as src:
            with WarpedVRT(src, crs=dst_crs, transform=dst_tf, width=w_px, height=h_px, resampling=Resampling.bilinear) as vrt:
                dtm = vrt.read(1).astype(np.float32)
        with rasterio.open(DSM_URL) as src:
            with WarpedVRT(src, crs=dst_crs, transform=dst_tf, width=w_px, height=h_px, resampling=Resampling.bilinear) as vrt:
                dsm = vrt.read(1).astype(np.float32)

    valid = np.isfinite(dtm) & np.isfinite(dsm) & (dtm > 500) & (dsm > 500)
    chm = np.where(valid, np.maximum(0.0, dsm - dtm), np.nan).astype(np.float32)
    np.savez_compressed(cache, chm=chm, x0=x_min, z0=z_min, res=res)
    return chm, x_min, z_min, res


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


def parse_height(tags: dict) -> float | None:
    h = tags.get("height") or tags.get("building:height")
    if h:
        m = re.search(r"([0-9]+(?:\.[0-9]+)?)", str(h))
        if m:
            val = float(m.group(1))
            if 2.2 <= val <= 160.0:
                return val
    lv = tags.get("building:levels")
    if lv:
        m = re.search(r"([0-9]+(?:\.[0-9]+)?)", str(lv))
        if m:
            val = float(m.group(1)) * 3.3
            if 2.5 <= val <= 160.0:
                return val
    return None


def sample_chm_height(chm: np.ndarray, x0: float, z0: float, res: float, poly: Polygon) -> float | None:
    minx, minz, maxx, maxz = poly.bounds
    c0, c1 = max(0, int((minx - x0) / res)), min(chm.shape[1] - 1, int((maxx - x0) / res))
    r0, r1 = max(0, int((minz - z0) / res)), min(chm.shape[0] - 1, int((maxz - z0) / res))
    if c1 < c0 or r1 < r0:
        return None
    sub = chm[r0 : r1 + 1, c0 : c1 + 1]
    vals = sub[np.isfinite(sub) & (sub > 2.0)]
    if vals.size < 2:
        return None
    return float(np.percentile(vals, 78))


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


def main():
    t = json.loads((DATA / "terrain.json").read_text())
    sample_y, bounds = terrain_sampler(t)
    x_min, z_min, x_max, z_max = bounds
    # Keep small inset so buildings stay comfortably inside terrain edge fade
    clip_box = box(x_min + 25.0, z_min + 25.0, x_max - 25.0, z_max - 25.0)
    lat_n, lon_w = unproject(x_min, z_min)
    lat_s, lon_e = unproject(x_max, z_max)

    raw = fetch_osm(lat_s, lon_w, lat_n, lon_e)
    chm, cx0, cz0, cres = fetch_chm(bounds)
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

        # Simplify slightly to keep triangle count crisp and compact
        simp = poly.simplify(0.25, preserve_topology=True)
        if simp.geom_type != "Polygon" or len(simp.exterior.coords) < 4:
            continue
        ring = [[round(x, 2), round(z, 2)] for x, z in list(simp.exterior.coords)[:-1]]

        btype = tags.get("building", "yes").lower()
        h = sample_chm_height(chm, cx0, cz0, cres, simp)
        osm_h = parse_height(tags)
        if h is None:
            h = osm_h if osm_h is not None else (5.5 if btype in RESIDENTIAL or simp.area < 240 else 10.5)
        elif osm_h is not None and abs(h - osm_h) > 12.0:
            h = osm_h
        h = max(3.0, min(90.0, h))

        is_house = (btype in RESIDENTIAL) or (btype == "yes" and simp.area < 280 and h < 9.5)
        roof = "pitched" if (is_house and h < 11.0 and simp.area < 360 and tags.get("roof:shape") != "flat") else "flat"
        kind = "house" if is_house else ("apartment" if btype in ("apartments", "dormitory") or h >= 12.0 else "commercial")

        # Base y at the lowest footprint corner so downhill corners never float
        ys = [sample_y(x, z) for x, z in ring]
        y_base = round(min(ys), 2)
        buildings.append({
            "id": oid,
            "ring": ring,
            "y": y_base,
            "h": round(h, 2),
            "roof": roof,
            "kind": kind,
        })

    # Post-filter overlap verification against buffered campus footprints
    for b in buildings:
        p = Polygon(b["ring"])
        assert not p.intersects(excl_union), f"Campus overlap escaped filter: {b['id']}"

    out = LOCAL / "surroundings_buildings.json"
    out.write_text(json.dumps({"count": len(buildings), "buildings": buildings}))
    print(f"Wrote {out.name}: {len(buildings)} surrounding buildings ({excluded} campus excluded), {out.stat().st_size / 1e6:.2f} MB")


if __name__ == "__main__":
    main()
