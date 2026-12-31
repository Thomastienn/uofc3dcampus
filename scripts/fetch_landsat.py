"""How green the campus was in each clear summer Landsat picture since 1984 -> data/records/landsat_greenness.json.

Usage: python3 scripts/fetch_landsat.py   (after fetch_hard_surface.py, which writes the campus parcels; then build_land.py)

Source: Landsat Collection 2 Level-2 surface reflectance (USGS and NASA), read from Microsoft's Planetary Computer: its search, then
only the campus and Nose Hill windows of three bands. Kept in local/landsat/ (search.json and one .npz a picture); delete to read again.
- Pictures: Tier 1, July and August. Each summer and sensor is tried from the least cloudy one, at most TRIES pictures, until WANT
  are clear. Clear is 90% of OSM's campus outline with no fill, cloud, cirrus, shadow or snow bit in the quality band. A picture that
  is not clear is kept as its quality band alone, and listed under rejected.
- Greenness is NDVI, (near infrared - red) / (near infrared + red), averaged over the clear 30 m pixels whose centre is in the area.
- pictures: a row each, with the search's own properties and, by area of land_area.py, [pixels, clear share, NDVI].
"""

import json
import time
import urllib.request
from datetime import date

import numpy as np
import rasterio
from affine import Affine
from rasterio.features import geometry_mask
from rasterio.warp import transform_geom
from rasterio.windows import Window, from_bounds
from shapely.geometry import mapping, shape

import land_area
from fetch_hard_surface import write

CACHE = land_area.DATA.parent / "local" / "landsat"
API = "https://planetarycomputer.microsoft.com/api"
AGENT = {"User-Agent": "Mozilla/5.0 (compatible; python-urllib)"}
SENSOR = {"landsat-4": "TM", "landsat-5": "TM", "landsat-7": "ETM", "landsat-8": "OLI", "landsat-9": "OLI"}
WANT, TRIES = {"TM": 5, "ETM": 3, "OLI": 4}, 8
BAD = 0b111111  # quality bits: fill, dilated cloud, cirrus, cloud, cloud shadow, snow
PAUSE = 2.5  # s between files: each takes 2 or 3 requests


def get(url, body=None):
    req = urllib.request.Request(url, body and json.dumps(body).encode(), {**AGENT, "Content-Type": "application/json"})
    return json.load(urllib.request.urlopen(req, timeout=120))


def search():
    """Every Tier 1 picture of July and August over the campus: {"read": day, "items": [id, properties, band links]}."""
    path = CACHE / "search.json"
    if not path.exists():
        url, body, items = f"{API}/stac/v1/search", {"collections": ["landsat-c2-l2"], "limit": 200,
                                                     "intersects": {"type": "Point", "coordinates": [-114.13, 51.078]}}, []
        while url:
            page = get(url, body)
            items += page["features"]
            following = next((k for k in page.get("links", []) if k["rel"] == "next"), {})
            url, body = following.get("href"), following.get("body", body)
            time.sleep(1)
        keep = [{"id": i["id"], "properties": i["properties"], "links": {b: i["assets"][b]["href"] for b in ("qa_pixel", "red", "nir08")}}
                for i in items if "-07-01" <= i["properties"]["datetime"][4:10] <= "-08-31"
                and i["properties"]["landsat:collection_category"] == "T1"]
        path.write_text(json.dumps({"read": date.today().isoformat(), "items": keep}))
    return json.loads(path.read_text())


class Pictures:
    """Pixel windows by picture and band, from the cache or the server."""

    def __init__(self, windows):
        self.windows, self.token, self.at = windows, None, 0

    def band(self, item, band):
        """{"campus" | "nose_hill": pixels, "..._transform": six numbers, "epsg": ...} of one band."""
        if time.time() - self.at > 1500:
            self.token, self.at = get(f"{API}/sas/v1/token/landsat-c2-l2")["token"], time.time()
        time.sleep(PAUSE)
        out = {}
        with rasterio.open(f"/vsicurl/{item['links'][band]}?{self.token}") as f:
            for name, area in self.windows.items():
                w = from_bounds(*shape(transform_geom("EPSG:4326", f.crs, mapping(area))).buffer(60).bounds, f.transform)
                w = w.round_offsets().round_lengths()
                w = Window(w.col_off, w.row_off, w.width + 1, w.height + 1)
                out[f"{name}_{band}"] = f.read(1, window=w, boundless=True, fill_value=1 if band == "qa_pixel" else 0)
                out[f"{name}_transform"] = np.array(f.window_transform(w))[:6]
            return {**out, "epsg": f.crs.to_epsg()}

    def read(self, item, bands):
        path = CACHE / f"{item['id']}.npz"
        have = dict(np.load(path)) if path.exists() else {}
        if missing := [b for b in bands if f"campus_{b}" not in have]:
            for b in missing:
                have |= self.band(item, b)
            np.savez_compressed(path, **have)
        return have


def pixels(z, window, area):
    """Mask of the window's pixels whose centre is in the area."""
    g = transform_geom("EPSG:4326", f"EPSG:{z['epsg']}", mapping(area))
    return geometry_mask([g], z[f"{window}_qa_pixel"].shape, Affine(*z[f"{window}_transform"]), invert=True)


def clear_share(z, area):
    return float(((z["campus_qa_pixel"][pixels(z, "campus", area)] & BAD) == 0).mean())


def greenness(z, window, area):
    """[pixels in the area, share of them clear, mean NDVI of the clear ones], NDVI None when there is none."""
    inside = pixels(z, window, area)
    red, nir = (z[f"{window}_{b}"] * 0.0000275 - 0.2 for b in ("red", "nir08"))  # the product's own scale to reflectance
    ok = inside & ((z[f"{window}_qa_pixel"] & BAD) == 0) & (red > 0) & (red < 1) & (nir > 0) & (nir < 1)
    ndvi = (nir[ok] - red[ok]) / (nir[ok] + red[ok])
    return [int(inside.sum()), round(float(ok.sum() / inside.sum()), 3), round(float(ndvi.mean()), 4) if ok.any() else None]


def choose(items, clear):
    """(pictures kept, [(picture, clear share)] turned down); clear(item) reads one and gives its clear share."""
    groups, kept, rejected = {}, [], []
    for i in items:
        groups.setdefault((i["properties"]["datetime"][:4], SENSOR[i["properties"]["platform"]]), []).append(i)
    for (_, sensor), group in sorted(groups.items()):
        got = 0
        for i in sorted(group, key=lambda i: (i["properties"]["eo:cloud_cover"], i["id"]))[:TRIES]:
            if got == WANT[sensor]:
                break
            if (share := clear(i)) >= 0.9:
                got += 1
                kept.append(i)
            else:
                rejected.append((i, share))
    return kept, rejected


def main():
    CACHE.mkdir(parents=True, exist_ok=True)
    outline = land_area.polygon(land_area.elements()[land_area.OUTLINE])
    pictures = Pictures({"campus": outline, "nose_hill": land_area.NOSE_HILL})
    found, areas = search(), land_area.areas()
    env = {"GDAL_DISABLE_READDIR_ON_OPEN": "EMPTY_DIR", "GDAL_INGESTED_BYTES_AT_OPEN": 32768, "GDAL_HTTP_USERAGENT": AGENT["User-Agent"]}
    with rasterio.Env(**env):
        kept, rejected = choose(found["items"], lambda i: clear_share(pictures.read(i, ["qa_pixel"]), outline))
        rows = []
        for i in sorted(kept, key=lambda i: i["properties"]["datetime"]):
            z = pictures.read(i, ["qa_pixel", "red", "nir08"])
            rows.append({"id": i["id"], "date": i["properties"]["datetime"][:10], "sensor": SENSOR[i["properties"]["platform"]],
                         "areas": {**{n: greenness(z, "campus", g) for n, g in areas.items()},
                                   "nose hill": greenness(z, "nose_hill", land_area.NOSE_HILL)}, "properties": i["properties"]})
    write("landsat_greenness.json", {
        "formatVersion": 1, "name": "Landsat Collection 2 Level-2, summer pictures of the campus", "licence": "No restrictions on use or redistribution (USGS)",
        "source": "https://planetarycomputer.microsoft.com/dataset/landsat-c2-l2", "read": found["read"],
        "note": __doc__.split("again.\n")[1].strip().replace("\n  ", " "), "searched": len(found["items"]),
        "rejected": [[i["id"], round(share, 3)] for i, share in rejected], "pictures": rows}, "pictures")


if __name__ == "__main__":
    main()
