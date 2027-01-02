"""The land and the trees of Calgary round campus, from LiDAR -> data/images/city_land.bin, data/images/city_trees.bin (viewer map/ground/city/, High).

Usage: python3 scripts/fetch_city_land.py   (needs rasterio and scipy; the tiles are kept in local/city_land/)

Source: NRCan HRDEM 1 m mosaic, bare-earth DTM and DSM (LiDAR "Calgary West", 2020), Open Government Licence - Canada, read at 2 m; buildings
masked with data/images/city_buildings.bin (run fetch_city_buildings.py first).
- city_land.bin: int16 little-endian, N x N heights in decimetres over data/terrain.json's datumM, rows from the north, over RECT edge to edge.
- city_trees.bin: 6 bytes a tree, in blocks of BLOCK m, the tallest first in each: int16 x, z (quarter metres from the viewer's origin), uint8 height
  (quarter metres), uint8 crown radius (decimetres), its high bit set on a conifer. Tops of the canopy over TOP m, off buildings, outside what data/trees.json
  covers; the small ones only as far off as they show (SEEN).
Conifer: a guess from the crown's shape, as in fetch_trees.py but coarser: the canopy drops to under CONE of its top 2 m out. Right for 76% of 7949 of that
script's trees, 40% of them conifers.
"""

import json
import struct
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd

from fetch_city_buildings import OUT as BUILDINGS, RECT
from fetch_surroundings import FOOT
from fetch_terrain import DTM

ROOT = Path(__file__).resolve().parent.parent
LAND, TREES = ROOT / "data" / "images" / "city_land.bin", ROOT / "data" / "images" / "city_trees.bin"
RAW = ROOT / "local" / "city_land"
DSM = DTM.replace("-dtm.tif", "-dsm.tif")
CELL, TILE, PAD, N = 2, 1000, 10, 129  # m a cell, cells a tile and round it, points a side of the land
BLOCK, TOP, SEEN, CONE = 1500, 4.0, 0.0022, 0.88


def read(url, x0, z0, n):
    import rasterio
    from rasterio.enums import Resampling
    from rasterio.transform import from_origin
    from rasterio.vrt import WarpedVRT

    import build_layout
    world = f"+proj=eqc +lat_ts={build_layout.LAT0} +lat_0={build_layout.LAT0} +lon_0={build_layout.LON0} +R={build_layout.EARTH_R} +units=m +no_defs"
    with rasterio.Env(GDAL_DISABLE_READDIR_ON_OPEN="EMPTY_DIR", GDAL_HTTP_MAX_RETRY=4, GDAL_HTTP_RETRY_DELAY=3), rasterio.open(url) as src, \
            WarpedVRT(src, crs=world, transform=from_origin(x0, -z0, CELL, CELL), width=n, height=n, resampling=Resampling.bilinear, src_nodata=src.nodata, nodata=np.nan) as vrt:
        return vrt.read(1, out_dtype="float32")


def tile(at):
    """(ground, canopy) of the tile at row j, column i, with PAD cells round it."""
    j, i = at
    f = RAW / f"{j}_{i}.npz"
    if not f.exists():
        x0, z0, n = RECT[0] + (i * TILE - PAD) * CELL, RECT[1] + (j * TILE - PAD) * CELL, TILE + 2 * PAD
        dtm, dsm = read(DTM, x0, z0, n), read(DSM, x0, z0, n)
        np.savez_compressed(f, dtm=dtm.astype("float32"), chm=np.clip(np.nan_to_num(dsm - dtm), 0, 60).astype("float16"))
    d = np.load(f)
    return d["dtm"], d["chm"].astype("float32")


def roofs(x0, z0, n):
    img = Image.new("L", (n, n), 0)
    draw = ImageDraw.Draw(img)
    for x, z, a, b, _h, t, _r in struct.iter_unpack("<hhHHHBB", BUILDINGS.read_bytes()):
        c = np.array([x / 4 - x0, z / 4 - z0]) / CELL
        if (c < -100).any() or (c > n + 100).any():
            continue
        u = np.array([np.cos(t * np.pi / 256), np.sin(t * np.pi / 256)])
        v = np.array([-u[1], u[0]])
        p, q = u * (a / 20 + 1.5) / CELL, v * (b / 20 + 1.5) / CELL
        draw.polygon([tuple(c + s * p + e * q) for s, e in ((-1, -1), (1, -1), (1, 1), (-1, 1))], fill=1)
    return np.array(img, bool)


def tops(at):
    """The tile's trees: x, z, height, radius, conifer."""
    j, i = at
    _, chm = tile(at)
    x0, z0 = RECT[0] + (i * TILE - PAD) * CELL, RECT[1] + (j * TILE - PAD) * CELL
    chm = np.where(roofs(x0, z0, len(chm)), 0, chm)
    # leaves are rough, a roof or bridge the mask missed is smooth, and a mast is a cell or two
    rough = nd.uniform_filter(np.abs(chm - nd.uniform_filter(chm, 3)), 3)
    lab, n = nd.label(chm > 2.5)
    k = np.arange(1, n + 1)
    ok = (nd.sum(chm > 2.5, lab, k) >= 3) & (nd.mean(rough, lab, k) > 0.35)
    s = nd.gaussian_filter(np.where(np.isin(lab, k[ok]), chm, 0), 0.6)
    near = nd.maximum_filter(s, size=3) == s
    wide = nd.maximum_filter(s, size=5) == s
    r, c = np.nonzero(np.where(chm > 9, wide, near) & (s > TOP * 0.8) & (chm > TOP) & (chm < 35))
    inside = (r >= PAD) & (c >= PAD) & (r < PAD + TILE) & (c < PAD + TILE)
    r, c = r[inside], c[inside]
    h = chm[r, c]
    round2 = np.mean([chm[r + a, c + b] for a, b in ((0, 1), (1, 0), (0, -1), (-1, 0))], 0)
    return np.stack([x0 + (c + 0.5) * CELL, z0 + (r + 0.5) * CELL, h, np.clip(0.28 * h, 1.2, 5.5), round2 < CONE * h], 1)


def main():
    RAW.mkdir(parents=True, exist_ok=True)
    side = -(-int(max(RECT[2], RECT[3])) // (TILE * CELL))
    tiles = [(j, i) for j in range(side) for i in range(side)]
    with ThreadPoolExecutor(6) as net:
        list(net.map(lambda t: tile(t) and None, tiles))
    datum = json.loads((ROOT / "data" / "terrain.json").read_text())["datumM"]
    ground = np.full((side * TILE, side * TILE), np.nan, "float32")
    for j, i in tiles:
        ground[j * TILE:(j + 1) * TILE, i * TILE:(i + 1) * TILE] = tile((j, i))[0][PAD:-PAD, PAD:-PAD]
    none = np.isnan(ground)
    print("ground", float(np.nanmin(ground)), "to", float(np.nanmax(ground)), "m,", round(100 * none.mean(), 2), "% none", flush=True)
    ground[none] = np.nanmean(ground)
    soft = nd.gaussian_filter(ground, RECT[2] / (N - 1) / CELL / 3)
    row, col = np.meshgrid(np.linspace(0, RECT[3] / CELL - 1, N), np.linspace(0, RECT[2] / CELL - 1, N), indexing="ij")
    land = nd.map_coordinates(soft, [row, col], order=1) - datum
    LAND.write_bytes(np.round(land * 10).astype("<i2").tobytes())
    with ThreadPoolExecutor(4) as cpu:
        t = np.concatenate(list(cpu.map(tops, tiles)))
    x0, z0, w, d = FOOT
    off = np.hypot(np.maximum(0, np.maximum(x0 - t[:, 0], t[:, 0] - x0 - w)), np.maximum(0, np.maximum(z0 - t[:, 1], t[:, 1] - z0 - d)))
    print(len(t), "tops", flush=True)
    t = t[(off > 0) & (t[:, 2] > SEEN * off)]
    t = t[np.lexsort((-t[:, 2], t[:, 0] // BLOCK, t[:, 1] // BLOCK))]
    TREES.write_bytes(b"".join(struct.pack("<hhBB", round(x * 4), round(z * 4), min(255, round(h * 4)), round(r * 10) | (128 if c else 0)) for x, z, h, r, c in t.tolist()))
    print("wrote", len(t), "trees,", int(t[:, 4].sum()), "conifers,", TREES.stat().st_size // 1000, "KB")


if __name__ == "__main__":
    main()
