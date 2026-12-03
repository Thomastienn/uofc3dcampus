"""Roof heights and ground levels for one building from NRCan HRDEM 1 m LiDAR (Calgary West 2020,
Open Government Licence - Canada), in the model frame of models/<CODE>/refpack/plans/outlines.json.

    python3 -I models/_tools/lidar_heights.py <CODE> [--cell 4] [--pad 15] [--at=x,y ...]

Reads only a window of the cloud-optimised DSM (first return: roofs, trees) and DTM (bare ground)
mosaics over HTTP (needs rasterio, ~10 s). Writes to models/<CODE>/refs/view_only/ (gitignored):
  lidar.npz          dsm, dtm (metres above sea level), x0, y1 (top-left corner), P (cell, m); row r,
                     column c is the cell centred at (x0 + (c + 0.5) * P, y1 - (r + 0.5) * P)
  lidar_heights.txt  what this prints: ground around the walls, roof levels, a height grid
  lidar.png          DSM - datum over the footprint (view it downscaled)
Heights are DSM - datum, the datum being the 10th percentile of the ground 2 m outside the walls
(scripts/fetch_terrain.py does the same). Pick your own z = 0 (the main entrance floor) from the
ground-by-side lines and subtract the difference. Trees read as roofs: check against imagery.
"""

import argparse
import json
import math
import os
import sys
import warnings

import numpy as np

URL = "/vsicurl/https://canelevation-dem.s3.ca-central-1.amazonaws.com/hrdem-mosaic-1m/3_3-mosaic-1m-{}.tif"
MODELS = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
KX, KY = 111320.0, 110540.0    # m per degree, as extract_plans.py builds the model frame
P = 0.5                        # output cell, m


def read(lat0, lon0, x0, y1, w, h):
    """DSM and DTM resampled (bilinear) onto the model-frame grid. The frame is an equirectangular
    projection about (lat0, lon0) with KX m/deg east and KY m/deg north: an eqc sphere of radius
    KX * 180 / pi, its y scaled by KY / KX."""
    import rasterio
    from affine import Affine
    from rasterio.enums import Resampling
    from rasterio.vrt import WarpedVRT
    os.environ.setdefault("GDAL_DISABLE_READDIR_ON_OPEN", "EMPTY_DIR")
    s = KX / KY
    crs = f"+proj=eqc +lat_ts={lat0} +lat_0={lat0} +lon_0={lon0} +R={KX * 180 / math.pi} +units=m +no_defs"
    out = []
    for kind in ("dsm", "dtm"):
        with rasterio.open(URL.format(kind)) as src, WarpedVRT(
                src, crs=crs, transform=Affine(P, 0, x0, 0, -P * s, y1 * s), width=w, height=h,
                resampling=Resampling.bilinear, src_nodata=src.nodata, nodata=np.nan) as vrt:
            out.append(vrt.read(1, out_dtype="float32"))
    return out


def main():
    ap = argparse.ArgumentParser(description=__doc__.split("\n\n")[0])
    ap.add_argument("code")
    ap.add_argument("--cell", type=float, default=4.0, help="grid cell of the printed height grid, m")
    ap.add_argument("--pad", type=float, default=15.0, help="margin around the footprint, m")
    ap.add_argument("--at", action="append", default=[], help="model-frame point --at=x,y (repeat): ground and DSM there")
    a = ap.parse_args()
    import shapely
    from shapely.geometry import Polygon
    O = json.load(open(os.path.join(MODELS, a.code, "refpack", "plans", "outlines.json")))
    lat0, lon0 = O["centroid_latlon"]
    fp = Polygon(O["osm_footprint"] or max((Polygon(g["exterior"]) for f in O["floors"].values()
                                             for g in f["polygons"]), key=lambda g: g.area).exterior.coords)
    bx0, by0, bx1, by1 = fp.bounds
    pts = [tuple(map(float, s.split(","))) for s in a.at]
    for x, y in pts:
        bx0, by0, bx1, by1 = min(bx0, x), min(by0, y), max(bx1, x), max(by1, y)
    x0, y1 = math.floor(bx0 - a.pad), math.ceil(by1 + a.pad)
    w, h = int(math.ceil((bx1 + a.pad - x0) / P)), int(math.ceil((y1 - by0 + a.pad) / P))
    dsm, dtm = read(lat0, lon0, x0, y1, w, h)
    gx, gy = np.meshgrid(x0 + (np.arange(w) + 0.5) * P, y1 - (np.arange(h) + 0.5) * P)

    rim = fp.buffer(2.0).exterior
    rp = [rim.interpolate(d) for d in np.arange(0, rim.length, 1.0)]
    cell = lambda p: (int((y1 - p.y) / P), int((p.x - x0) / P))
    ground = np.array([dtm[cell(p)] for p in rp])
    datum = float(np.nanpercentile(ground, 10))
    c = fp.centroid
    lines = [f"{a.code}: NRCan HRDEM 1 m (2020), model frame of refpack/plans/outlines.json, centroid {lat0}, {lon0}",
             f"datum (10th pct of the ground 2 m outside the walls) = {datum:.2f} m asl; all heights below are m above it",
             "ground by side (median DTM - datum): " + ", ".join(
                 f"{n} {np.nanmedian([g for p, g in zip(rp, ground) if (round(math.degrees(math.atan2(p.x - c.x, p.y - c.y)) / 45) % 8) == i]) - datum:+.1f}"
                 for i, n in enumerate(("N", "NE", "E", "SE", "S", "SW", "W", "NW")))]
    inner = shapely.contains_xy(fp.buffer(-1.0), gx, gy)
    v = dsm[inner & np.isfinite(dsm)] - datum
    hist, edges = np.histogram(v, bins=np.arange(math.floor(v.min()), v.max() + 0.2, 0.2))
    sm = np.convolve(hist, [1, 2, 3, 2, 1], "same")
    peaks = [i for i in range(len(sm)) if sm[i] == sm[max(0, i - 3):i + 4].max() and hist[max(0, i - 1):i + 2].sum() * P * P >= 15]
    lines.append("roof levels (DSM histogram peaks, area within +-0.2 m): " + ", ".join(
        f"{edges[i] + 0.1:.1f} m ({hist[max(0, i - 1):i + 2].sum() * P * P:.0f} m2)" for i in peaks))
    lines.append(f"top: {v.max():.1f} m (99th pct {np.percentile(v, 99):.1f}); footprint {fp.area:.0f} m2")
    for x, y in pts:
        r, k = int((y1 - y) / P), int((x - x0) / P)
        lines.append(f"at ({x:g}, {y:g}): ground {dtm[r, k] - datum:+.2f} m ({dtm[r, k]:.2f} asl), DSM {dsm[r, k] - datum:+.2f} m")

    n = int(a.cell / P)
    rows, cols = h // n, w // n
    blk = lambda m: m[:rows * n, :cols * n].reshape(rows, n, cols, n)
    with np.errstate(all="ignore"), warnings.catch_warnings():
        warnings.simplefilter("ignore", RuntimeWarning)              # all-NaN cells outside the footprint
        med = np.nanmedian(blk(np.where(inner, dsm, np.nan)), axis=(1, 3)) - datum
    keep_r, keep_c = np.flatnonzero(np.isfinite(med).any(1)), np.flatnonzero(np.isfinite(med).any(0))
    lines.append(f"\nheight grid: median DSM - datum per {a.cell:g} m cell inside the footprint ('.' outside); "
                 f"header = cell-centre x (west to east), first column = cell-centre y (north to south)")
    lines.append("y \\ x " + " ".join(f"{x0 + (i + 0.5) * a.cell:5.0f}" for i in keep_c))
    for r in keep_r:
        lines.append(f"{y1 - (r + 0.5) * a.cell:5.0f} " + " ".join("    ." if np.isnan(m) else f"{m:5.1f}" for m in med[r, keep_c]))
    text = "\n".join(lines)
    print(text)

    out = os.path.join(MODELS, a.code, "refs", "view_only")
    os.makedirs(out, exist_ok=True)
    np.savez_compressed(os.path.join(out, "lidar.npz"), dsm=dsm, dtm=dtm, x0=x0, y1=y1, P=P, datum=datum)
    open(os.path.join(out, "lidar_heights.txt"), "w").write(text + "\n")
    import matplotlib
    matplotlib.use("Agg")
    import matplotlib.pyplot as plt
    fig, ax = plt.subplots(figsize=(8, 8 * h / w + 0.5), dpi=96)
    im = ax.imshow(dsm - datum, extent=(x0, x0 + w * P, y1 - h * P, y1), cmap="turbo", vmin=0, vmax=max(1.0, float(np.percentile(v, 99.5))))
    cs = ax.contour(gx, gy, np.where(inner, dsm - datum, np.nan), levels=sorted(edges[i] + 0.1 for i in peaks), colors="k", linewidths=0.5)
    ax.clabel(cs, fontsize=6, fmt="%.1f")
    ax.plot(*fp.exterior.xy, "w-", lw=1)
    ax.set_title(f"{a.code} DSM - datum ({datum:.2f} m asl), model frame m")
    ax.grid(alpha=0.3)
    fig.colorbar(im, ax=ax, shrink=0.7)
    fig.savefig(os.path.join(out, "lidar.png"), bbox_inches="tight")
    print(f"wrote {out}/lidar.npz, lidar_heights.txt, lidar.png", file=sys.stderr)


if __name__ == "__main__":
    main()
