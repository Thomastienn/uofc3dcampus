"""Bare-ground terrain under the main campus -> data/terrain.json (viewer bake.ts and main.ts).

Usage: python3 scripts/fetch_terrain.py   (needs rasterio: pip install rasterio)

Source: NRCan HRDEM 1 m mosaic, bare-earth DTM (LiDAR "Calgary West", 2020), Open Government Licence - Canada.
Only the campus window of the 186 GB cloud-optimised GeoTIFF is read, over HTTP range requests.
- grid: heights (decimetres above datumM) every STEP m in world metres (x east, z south, build_layout.py origin),
  row by row from (x0, z0); the viewer draws the ground on it and drapes the map over it
- buildings: y of each building's ground floor (models and floors stand on it): measured in data/floor_levels.json,
  else from the 1 m data; grid points within PAD of a footprint are set to the nearest footprint's, so the slope does
  not cut through its ground-floor plan
Footprints farther than NEAR from the origin (Spy Hill, downtown, the observatory) are not covered: flat at y = 0.
"""

import json
import os
from pathlib import Path

import numpy as np
import shapely
from shapely.geometry import Point, Polygon, box

import build_layout  # lat/lon -> world metres

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "data"
DTM = "/vsicurl/https://canelevation-dem.s3.ca-central-1.amazonaws.com/hrdem-mosaic-1m/3_3-mosaic-1m-dtm.tif"
NEAR = 2000.0  # m from the origin: main campus, Foothills, the Oval
MARGIN = 450.0  # m past the footprints: fetch_osm.py GROUND_RADIUS (400 m) map, and some
# m, viewer grid cell. 12 m halves the float under buildings (1 m DTM samples 1567 -> 885) but drapes the map into
# 670 k triangles (16 m: 542 k), osm.bin +0.57 MB gzipped, with the download already past budget.test.ts; 8 m ~1 M
STEP = 16
RIM = 2.0  # m outside the walls, where the base height is sampled
BASE_PCT = 10  # percentile of the ground around the walls taken as the base
PAD = STEP  # m around a footprint levelled to its base
# m, ground this far below a measured base keeps its height (lower doors: ENG courtyard, SS east B1, CHD);
# 0.75 vs 1.0 at 12 m: 1 m DTM float samples +9, buried samples -422 (local/ground/padexp.py metric)
DROP = 0.75
# built over since the 2020 LiDAR: world box (x0, z0, x1, z1) -> finished grade in m above datumM; the DTM there is
# the dig. shortcut: hand-drawn boxes from the dtm1m pit outline and 2026 Street View, redo with a newer DTM
FILLS = {
    "HNSC": ((24, -8, 90, 44), -0.9),  # pit to -5.3; doors at grade -0.6..-1.0
    "MTH": ((352, 64, 406, 166), -2.3),  # pit to -4.9 (SH SE face, MTH); plaza = SH/MTH floor 01
}


def base(h, x0, z0, ring):
    """Ground-floor y: low percentile of the ground just outside the walls (1 m data, metres above sea level).
    Rounded to the grid's decimetres in main(), so a pad is exactly at its building's base.
    shortcut: a hillside building stands on its downhill side (uphill walls go into the slope), so a building
    entered on 02 from uphill is drawn right but its floor numbers do not say so; data/floor_levels.json overrides it."""
    rim = ring.buffer(RIM).exterior
    pts = [rim.interpolate(d) for d in np.arange(0, rim.length, 1.0)]
    v = [h[int(p.y - z0), int(p.x - x0)] for p in pts if 0 <= p.y - z0 < h.shape[0] and 0 <= p.x - x0 < h.shape[1]]
    v = [x for x in v if np.isfinite(x)]
    return float(np.percentile(v, BASE_PCT)) if v else None


def fill(h, x0, z0, datum):
    """Raise the 1 m ground in FILLS to at least its finished grade (h: metres above sea level, row = z, col = x)."""
    h = h.copy()
    for (a, b, c, d), y in FILLS.values():
        win = h[int(b - z0):int(d - z0), int(a - x0):int(c - x0)]
        win[...] = np.fmax(win, y + datum)
    return h


def pads(cells, gx, gz, near, bases, measured):
    """Level the grid around the footprints: a point within PAD of footprints takes the base of the nearest one, so
    touching buildings each stand on their own base up to the line between them (the lower base everywhere floated
    the higher one's edge). cells, bases: metres above datumM; returns a copy."""
    out, dist = cells.copy(), np.full(cells.shape, np.inf)
    for k, y in bases.items():
        d = shapely.distance(near[k], shapely.points(gx, gz))
        w = (d <= PAD) & (d < dist)
        # a measured base can stand a storey above the real ground on the downhill side: keep that ground, not a
        # plinth over the building's lower doors (an estimated base is the low ground already)
        keep = (cells < y - DROP) & (k in measured)
        out, dist = np.where(w & ~keep, y, np.where(w, cells, out)), np.where(w, d, dist)
    return out


def main():
    import rasterio
    from rasterio.enums import Resampling
    from rasterio.transform import from_origin
    from rasterio.vrt import WarpedVRT

    osm = {b: Polygon(build_layout.to_world(f["ring"])) for b, f in json.loads((DATA / "osm.json").read_text())["buildings"].items()}
    layout = json.loads((DATA / "layout.json").read_text())["buildings"]
    # buildings without an OSM way (Craigie Hall's wings): their layout box
    rings = osm | {b: box(e["center"][0] - e["size"][0] / 2, e["center"][1] - e["size"][1] / 2,
                          e["center"][0] + e["size"][0] / 2, e["center"][1] + e["size"][1] / 2)
                   for b, e in layout.items() if b not in osm and e["status"] == "placed"}
    near = {b: r for b, r in rings.items() if r.centroid.distance(Point(0, 0)) < NEAR}
    b = np.array([r.bounds for r in near.values()])  # minx, minz, maxx, maxz
    x0, z0 = np.floor(b[:, 0].min() - MARGIN), np.floor(b[:, 1].min() - MARGIN)
    nx, nz = int(np.ceil((b[:, 2].max() + MARGIN - x0) / STEP)), int(np.ceil((b[:, 3].max() + MARGIN - z0) / STEP))
    w, hgt = nx * STEP, nz * STEP
    # world metres as a projection: equirectangular about LAT0/LON0 (north up, so z = -y)
    world = (f"+proj=eqc +lat_ts={build_layout.LAT0} +lat_0={build_layout.LAT0} +lon_0={build_layout.LON0} "
             f"+R={build_layout.EARTH_R} +units=m +no_defs")
    os.environ.setdefault("GDAL_DISABLE_READDIR_ON_OPEN", "EMPTY_DIR")
    with rasterio.open(DTM) as src, WarpedVRT(src, crs=world, transform=from_origin(x0, -z0, 1, 1), width=w, height=hgt,
                                              resampling=Resampling.bilinear, src_nodata=src.nodata, nodata=np.nan) as vrt:
        h = vrt.read(1, out_dtype="float32")  # row r = world z0 + r + 0.5, column c = x0 + c + 0.5
    print(f"read {w} x {hgt} m, {np.isnan(h).mean():.1%} without data")
    datum = round(float(h[int(-z0), int(-x0)]), 1)  # ground at the origin is y = 0
    h = fill(h, x0, z0, datum)
    cells = np.nanmean(h.reshape(nz, STEP, nx, STEP), axis=(1, 3))  # one height per cell, at its centre
    cells = np.where(np.isfinite(cells), cells, datum)  # shortcut: a hole in the LiDAR is drawn at the datum
    bases = {k: round(v - datum, 1) for k, r in sorted(near.items()) if (v := base(h, x0, z0, r)) is not None}
    # measured floor 01 height -> base: the y of the layout's floor 01 (F01, or F1) lands on it
    levels = json.loads((DATA / "floor_levels.json").read_text())["buildings"]
    one = lambda k: next(f["y"] for i, f in layout[k]["floors"].items() if i in (f"{k}/F01", f"{k}/F1"))
    measured = {k: round(v["floor01_y"] - one(k), 1) for k, v in levels.items() if k in near}
    bases |= measured
    gx, gz = np.meshgrid(x0 + (np.arange(nx) + 0.5) * STEP, z0 + (np.arange(nz) + 0.5) * STEP)
    grid = np.round(pads(cells - datum, gx, gz, near, bases, measured) * 10).astype(int)
    doc = {"source": "NRCan HRDEM 1 m mosaic DTM (LiDAR Calgary West 2020), Open Government Licence - Canada",
           "note": "heights: decimetres above datumM, row by row (z, then x) at x0 + (i + 0.5) * step, z0 + (j + 0.5) * step; "
                   "buildings: ground-floor y in metres above datumM",
           "datumM": datum, "x0": x0, "z0": z0, "step": STEP, "nx": nx, "nz": nz,
           "buildings": bases, "heights": grid.ravel().tolist()}
    (DATA / "terrain.json").write_text(json.dumps(doc, separators=(",", ":")))
    print(f"wrote data/terrain.json: {nx} x {nz} cells of {STEP} m, datum {datum} m, {len(bases)} building bases, "
          f"y {grid.min() / 10:+.1f} to {grid.max() / 10:+.1f} m")


if __name__ == "__main__":
    main()
