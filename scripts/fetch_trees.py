"""Trees around the main campus from LiDAR -> data/trees.json (viewer bake.ts, map/ground/osmGround.ts).

Usage: python3 scripts/fetch_trees.py   (needs rasterio and scipy)

Source: NRCan HRDEM 1 m mosaic, DSM minus bare-earth DTM (LiDAR "Calgary West", 2020), Open Government Licence -
Canada; building outlines (masked out) from OpenStreetMap, (c) OpenStreetMap contributors, ODbL.
- crowns: canopy over MIN_H m, off buildings and bridges, rough like foliage (roofs are smooth planes), MIN_AREA m2 or more
- tops: local maxima of the smoothed canopy, one per crown radius (~0.15 x height)
- not a tree: a top whose canopy drops away within 2.5 m (shoulder under NOT_TREE) is a pole or wall edge, dropped
- kind: "c" conifer when the crown falls away steeply from its top (shoulder < CONIFER), else "b" broadleaf;
  data/tree_survey.json (Street View, 2026) overrides that per tree, drops false hits and adds trees planted since 2020
- species: scripts/fetch_city_trees.py names the tops that a City of Calgary tree record stands on (5th item: its WAM_ID)
The window is data/terrain.json's (main campus, Foothills and the Oval with their 450 m margin).
"""

import json
import os
from datetime import date
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd

import build_layout  # lat/lon <-> world metres
import fetch_city_trees
from fetch_osm import overpass
from fetch_terrain import DTM

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "data"
DSM = DTM.replace("-dtm.tif", "-dsm.tif")
MIN_H = 2.5  # m canopy counted as a crown
TOP_H = 5.0  # m, lowest tree top kept: the survey found over half of 3-5 m tops were poles, walls or shrubs
MAX_H = 30.0  # m, taller is a crane or mast (MacKimmie was a building site in 2020); Calgary's tallest cottonwoods ~25
MIN_AREA = 6  # m2 of canopy in one blob: lamp posts and signs are 1-4
ROUGH = 0.25  # m mean residual of the DSM from its blur over a blob: roofs, shelters and bridges are below
PAD = 2  # m around building outlines: the LiDAR edge of a roof spills past the outline
CONIFER = 0.0  # shoulder (canopy 1.5-2.5 m from the top / top height) under this is a conifer; set from tree_survey.json
NOT_TREE = 0.0  # shoulder under this is a pole, wall or roof edge, not a crown; set from tree_survey.json
SNAP = 3.0  # m, a survey point labels the nearest top within this


def read(url, x0, z0, w, h):
    import rasterio
    from rasterio.enums import Resampling
    from rasterio.transform import from_origin
    from rasterio.vrt import WarpedVRT
    world = (f"+proj=eqc +lat_ts={build_layout.LAT0} +lat_0={build_layout.LAT0} +lon_0={build_layout.LON0} "
             f"+R={build_layout.EARTH_R} +units=m +no_defs")
    os.environ.setdefault("GDAL_DISABLE_READDIR_ON_OPEN", "EMPTY_DIR")
    with rasterio.open(url) as src, WarpedVRT(src, crs=world, transform=from_origin(x0, -z0, 1, 1), width=w, height=h,
                                              resampling=Resampling.bilinear, src_nodata=src.nodata, nodata=np.nan) as vrt:
        return vrt.read(1, out_dtype="float32")  # row r = world z0 + r + 0.5, column c = x0 + c + 0.5


def to_latlon(x, z):
    r, lat0 = build_layout.EARTH_R, np.radians(build_layout.LAT0)
    return build_layout.LAT0 - np.degrees(z / r), build_layout.LON0 + np.degrees(x / (r * np.cos(lat0)))


def buildings(x0, z0, w, h):
    """Mask of OSM building outlines and road bridges (1 m cells)."""
    s, n = to_latlon(0, z0 + h)[0], to_latlon(0, z0)[0]
    west, east = to_latlon(x0, 0)[1], to_latlon(x0 + w, 0)[1]
    bb = f"({s:.5f},{west:.5f},{n:.5f},{east:.5f})"
    els = overpass(f"[out:json][timeout:180];(way[building]{bb};relation[building]{bb};way[highway][bridge=yes]{bb};);out geom;")
    img = Image.new("L", (w, h), 0)
    draw = ImageDraw.Draw(img)
    px = lambda g: [(x - x0, z - z0) for x, z in build_layout.to_world([[p["lat"], p["lon"]] for p in g])]
    for e in els:
        if e["type"] == "relation":
            for m in e.get("members", []):
                if m.get("role") == "outer" and "geometry" in m:
                    draw.polygon(px(m["geometry"]), fill=1, outline=1)
        elif "building" in e.get("tags", {}):
            draw.polygon(px(e["geometry"]), fill=1, outline=1)
        else:
            draw.line(px(e["geometry"]), fill=1, width=10)  # shortcut: every bridge deck 10 m wide; fine at 1 m crowns
    return nd.binary_dilation(np.array(img, bool), iterations=PAD)


def tops(chm, dsm, roofs):
    """Tree tops as (row, col, height, shoulder) arrays."""
    res = nd.uniform_filter(np.abs(dsm - nd.gaussian_filter(dsm, 1.0)), 3)
    tall = (chm > MIN_H) & ~roofs
    lab, n = nd.label(tall)
    idx = np.arange(1, n + 1)
    ok = (nd.sum(tall, lab, idx) >= MIN_AREA) & (nd.mean(res, lab, idx) > ROUGH)
    tree = np.isin(lab, idx[ok])
    s = nd.gaussian_filter(np.where(tree, chm, 0), 1.0)
    j, i = np.nonzero((s == nd.maximum_filter(s, size=5)) & tree & (s > TOP_H) & (chm < MAX_H))
    hs = chm[j, i]
    taken, keep = np.zeros(chm.shape, bool), []
    for k in np.argsort(-hs):  # tallest first; each claims its crown radius
        if taken[j[k], i[k]]:
            continue
        r = max(2, round(0.15 * hs[k]))
        taken[max(0, j[k] - r):j[k] + r + 1, max(0, i[k] - r):i[k] + r + 1] = True
        keep.append(k)
    j, i, hs = j[keep], i[keep], hs[keep]
    ang = np.linspace(0, 2 * np.pi, 16, endpoint=False)
    ring = lambda r: np.mean([chm[np.clip(j + np.round(r * np.sin(a)).astype(int), 0, chm.shape[0] - 1),
                                  np.clip(i + np.round(r * np.cos(a)).astype(int), 0, chm.shape[1] - 1)] for a in ang], 0)
    return j, i, hs, (ring(1.5) + ring(2.5)) / 2 / hs


def survey(trees):
    """Apply data/tree_survey.json: per-tree kinds, drops and adds. trees: [[lat, lon, h, kind]] (changed in place)."""
    path = DATA / "tree_survey.json"
    if not path.exists():
        return trees
    doc = json.loads(path.read_text())
    xz = build_layout.to_world([t[:2] for t in trees])
    def near(lat, lon):
        d = np.hypot(*(xz - build_layout.to_world([[lat, lon]])[0]).T)
        return d.argmin() if d.min() <= SNAP else None

    for lat, lon, kind in doc.get("kinds", []):
        if (k := near(lat, lon)) is not None:
            trees[k][3] = kind
    drop = {k for lat, lon in doc.get("drop", []) if (k := near(lat, lon)) is not None}
    return [t for k, t in enumerate(trees) if k not in drop] + [list(t) for t in doc.get("add", [])]


def main():
    t = json.loads((DATA / "terrain.json").read_text())
    x0, z0, w, h = t["x0"], t["z0"], t["nx"] * t["step"], t["nz"] * t["step"]
    dtm, dsm = read(DTM, x0, z0, w, h), read(DSM, x0, z0, w, h)
    chm = np.clip(np.nan_to_num(dsm - dtm), 0, None)
    j, i, hs, sh = tops(chm, np.nan_to_num(dsm), buildings(x0, z0, w, h))
    lat, lon = to_latlon(x0 + i + 0.5, z0 + j + 0.5)
    cal = json.loads((DATA / "tree_survey.json").read_text()) if (DATA / "tree_survey.json").exists() else {}
    conifer, not_tree = cal.get("conifer", CONIFER), cal.get("not_tree", NOT_TREE)
    trees = [[round(float(a), 6), round(float(o), 6), round(float(e), 1), "c" if s < conifer else "b"]
             for a, o, e, s in zip(lat, lon, hs, sh) if s >= not_tree]
    trees = fetch_city_trees.apply(survey(trees), fetch_city_trees.read())
    doc = {"source": "NRCan HRDEM 1 m DSM - DTM (LiDAR Calgary West 2020), Open Government Licence - Canada; building mask "
                     "(c) OpenStreetMap contributors, ODbL; kinds checked in Google Street View (data/tree_survey.json)"
                     + fetch_city_trees.SOURCE_ADD,
           "fetched": date.today().isoformat(), "note": fetch_city_trees.NOTE,
           "trees": trees}
    (DATA / "trees.json").write_text(json.dumps(doc, separators=(",", ":")))
    print(f"wrote data/trees.json: {len(trees)} trees, {sum(t[3] == 'c' for t in trees)} conifers, "
          f"height median {np.median([t[2] for t in trees]):.1f} m")


if __name__ == "__main__":
    main()
