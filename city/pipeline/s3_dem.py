"""Stage 3: elevation. 1 m lidar ground + surface near campus, coarser outward, 30 m world DEM for the Rockies."""
import math
import numpy as np
import rasterio
from rasterio.enums import Resampling
from rasterio.transform import from_origin
from rasterio.vrt import WarpedVRT
from rasterio.warp import reproject
from config import CACHE, FULL_HALF, FAR_HALF, FAR_SHIFT_X
from geo import LOCAL, to_lonlat

H = "https://canelevation-dem.s3.ca-central-1.amazonaws.com/hrdem-mosaic-1m/3_3-mosaic-1m-{}.tif"
env = dict(GDAL_DISABLE_READDIR_ON_OPEN="EMPTY_DIR", GDAL_HTTP_MULTIPLEX="YES", GDAL_HTTP_MAX_RETRY="4", GDAL_CACHEMAX=512)


def grab(url, cx, half, step, **kw):
    n = int(round(2 * half / step))
    t = from_origin(cx - half, half, step, step)
    with rasterio.open(url, **kw) as src, WarpedVRT(src, crs=LOCAL, transform=t, width=n, height=n, resampling=Resampling.bilinear) as v:
        a = v.read(1, masked=True).astype("f4").filled(np.nan)
    print(url.rsplit("/", 1)[1], n, "range", np.nanmin(a), np.nanmax(a), "nan%", round(100 * np.isnan(a).mean(), 2), flush=True)
    return a


with rasterio.Env(**env):
    for kind in ("dtm", "dsm"):
        if not (CACHE / f"{kind}_inner.npy").exists():
            np.save(CACHE / f"{kind}_inner.npy", grab(H.format(kind), 0, 2000, 1.0))
        np.save(CACHE / f"{kind}_full.npy", grab(H.format(kind), 0, FULL_HALF + 300, 4.0, overview_level=1))  # level 1 = 4 m
    step = 120.0
    n = int(2 * FAR_HALF / step)
    far = np.full((n, n), np.nan, "f4")
    t = from_origin(FAR_SHIFT_X - FAR_HALF, FAR_HALF, step, step)
    xs, ys = np.meshgrid([FAR_SHIFT_X - FAR_HALF, FAR_SHIFT_X + FAR_HALF], [-FAR_HALF, FAR_HALF])
    lon, lat = to_lonlat(xs.ravel(), ys.ravel())
    for la in range(math.floor(min(lat)), math.floor(max(lat)) + 1):
        for lo in range(math.floor(min(lon)), math.floor(max(lon)) + 1):
            name = f"Copernicus_DSM_COG_10_N{la:02d}_00_W{-lo:03d}_00_DEM"
            with rasterio.open(f"https://copernicus-dem-30m.s3.amazonaws.com/{name}/{name}.tif") as s:
                d = np.full_like(far, np.nan)
                reproject(rasterio.band(s, 1), d, dst_transform=t, dst_crs=LOCAL, dst_nodata=np.nan, resampling=Resampling.average)
                far = np.where(np.isnan(far), d, far)
    print("far", far.shape, np.nanmin(far), np.nanmax(far), "nan%", 100 * np.isnan(far).mean())
    np.save(CACHE / "dem_far.npy", far)
