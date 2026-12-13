"""Stage 4: imagery tiers, warped from Web Mercator to local metres. A missing tile fails the run."""
import math
import sys
import time
from concurrent.futures import ThreadPoolExecutor
from io import BytesIO
import numpy as np
import requests
from PIL import Image
from rasterio.transform import from_bounds, from_origin
from rasterio.warp import Resampling, reproject
from config import CACHE, TIERS, UA, FAR_SHIFT_X
from geo import LOCAL, to_lonlat

URL = "https://services.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
R = 20037508.342789244
ses = requests.Session()


def tile(z, x, y):
    p = CACHE / "tiles" / str(z) / f"{x}_{y}.jpg"
    if not p.exists():
        for k in range(5):
            try:
                r = ses.get(URL.format(z=z, x=x, y=y), headers=UA, timeout=30)
                if r.ok and r.content[:2] == b"\xff\xd8":
                    p.parent.mkdir(parents=True, exist_ok=True)
                    p.write_bytes(r.content)
                    break
            except requests.RequestException:
                pass
            time.sleep(1 + 2 * k)
        else:
            raise SystemExit(f"missing tile {z}/{x}/{y}")
    return np.asarray(Image.open(p).convert("RGB"))


def merc(lon, lat):
    return math.radians(lon) * 6378137, math.asinh(math.tan(math.radians(lat))) * 6378137


def patch(name, cx, cy, half, res, z, tag):
    n = int(round(2 * half / res))
    c = [merc(*to_lonlat(cx + a, cy + b)) for a in (-half, 0, half) for b in (-half, 0, half)]
    s = 2 * R / 2 ** z
    x0, x1 = int((min(p[0] for p in c) + R) // s), int((max(p[0] for p in c) + R) // s)
    y0, y1 = int((R - max(p[1] for p in c)) // s), int((R - min(p[1] for p in c)) // s)
    W, H = x1 - x0 + 1, y1 - y0 + 1
    src = np.zeros((3, H * 256, W * 256), "u1")
    jobs = [(x, y) for y in range(y0, y1 + 1) for x in range(x0, x1 + 1)]

    def put(j):
        src[:, (j[1] - y0) * 256:(j[1] - y0 + 1) * 256, (j[0] - x0) * 256:(j[0] - x0 + 1) * 256] = tile(z, *j).transpose(2, 0, 1)
    with ThreadPoolExecutor(8) as ex:
        list(ex.map(put, jobs))
    dst = np.zeros((3, n, n), "u1")  # 1e-4: GDAL reads an exact (0, 0) origin at 1 m/px as "no georeference"
    reproject(src, dst, src_transform=from_bounds(x0 * s - R, R - (y1 + 1) * s, (x1 + 1) * s - R, R - y0 * s, W * 256, H * 256),
              src_crs=3857, dst_transform=from_origin(cx - half + 1e-4, cy + half, res, res), dst_crs=LOCAL, resampling=Resampling.cubic, num_threads=8)
    black = float((dst.max(0) == 0).mean())
    if black > .01:
        raise SystemExit(f"{name} {tag}: {black:.0%} black after warp")
    Image.fromarray(dst.transpose(1, 2, 0)).save(CACHE / f"img_{name}_{tag}.jpg", quality=93)
    print(name, tag, "tiles", len(jobs), "px", n, "black%", round(100 * black, 3), flush=True)


for name in sys.argv[1:] or TIERS:
    half, res, z, k = TIERS[name]
    h = half / k
    ox = FAR_SHIFT_X if name == "far" else 0
    for j in range(k):
        for i in range(k):
            patch(name, ox - half + h * (2 * i + 1), half - h * (2 * j + 1), h, res, z, f"{i}{j}")
