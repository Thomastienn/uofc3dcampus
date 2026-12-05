"""The Rockies as seen from campus -> data/horizon.png (viewer life/light/skyDome.ts draws it low on the sky).

Usage: python3 scripts/fetch_horizon.py   (needs rasterio: pip install rasterio, and Pillow)

Source: Copernicus DEM GLO-90 (90 m), read over HTTP from the AWS open data bucket. Credit: produced using Copernicus
WorldDEM-30 (c) DLR e.V. 2010-2014 and (c) Airbus Defence and Space GmbH 2014-2018, provided under COPERNICUS by the
European Union and ESA.
A panorama rendered by ray marching the DEM from campus: one ray per texel (2 x 2 per texel, averaged), bearings B0..B1
across (clockwise from north), elevations E0..E1 degrees down the rows (top row E1), terrain from NEAR to FAR km only, so
the city's own hills do not hide the view the map camera has. Earth curve less refraction. The texels are data for the
shader, not colours: r: hillshade (0 shade .. 1 lit), g: altitude for the snow line (0 at 1000 m .. 1 at 3600 m),
b: distance haze, a: coverage.
"""

from pathlib import Path

import numpy as np
import rasterio
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
LAT0, LON0 = 51.078, -114.13  # build_layout.py origin
EYE = 1110 + 30  # m above sea level: campus ground, and a little up, as the map camera is
R = 6371008.8
K = 0.13  # refraction
# shortcut: copies of viewer life/light/skyDome.ts ROCKIES, update both together
B0, B1, E0, E1, W, H = 195.0, 305.0, -0.5, 2.0, 2560, 128
NEAR, FAR, DS = 25.0, 150.0, 0.09  # km
SUN = (160.0, 40.0)  # hillshade light, azimuth and elevation in degrees: mid-day, from the south-south-east
URL = "/vsicurl/https://copernicus-dem-90m.s3.amazonaws.com/Copernicus_DSM_COG_30_{0}_00_{1}_00_DEM/Copernicus_DSM_COG_30_{0}_00_{1}_00_DEM.tif"


def tiles():
    """(lat, lon) of each tile's south-west corner -> (heights, hillshade, transform)."""
    az, el = np.radians(SUN[0]), np.radians(SUN[1])
    light = np.array([np.sin(az) * np.cos(el), np.cos(az) * np.cos(el), np.sin(el)])  # east, north, up
    out = {}
    for lat in (49, 50, 51):
        for lon in (-117, -116, -115):
            with rasterio.open(URL.format(f"N{lat:02d}", f"W{-lon:03d}")) as f:
                h, tr = f.read(1).astype(np.float32), f.transform
            dx = tr.a * 111320 * np.cos(np.radians(lat + 0.5))  # m per column, east
            dy = -tr.e * 110570  # m per row, south
            gy, gx = np.gradient(h, dy, dx)  # rows run south, so -gy is the slope northward
            n = np.stack([-gx, gy, np.ones_like(h)])
            shade = np.clip(np.tensordot(light, n, 1) / np.linalg.norm(n, axis=0), 0, 1)
            out[(lat, lon)] = (h, shade.astype(np.float32), tr)
    return out


def sample(t, lat, lon):
    """DEM height and hillshade at lat, lon arrays (nearest sample), 0 off the tiles."""
    h, s = np.zeros(lat.shape, np.float32), np.zeros(lat.shape, np.float32)
    for (la, lo), (a, sh, tr) in t.items():
        m = (lat >= la) & (lat < la + 1) & (lon >= lo) & (lon < lo + 1)
        col = np.clip(((lon[m] - tr.c) / tr.a).astype(int), 0, a.shape[1] - 1)
        row = np.clip(((lat[m] - tr.f) / tr.e).astype(int), 0, a.shape[0] - 1)
        h[m], s[m] = a[row, col], sh[row, col]
    return h, s


def main():
    t = tiles()
    km = np.arange(NEAR, FAR, DS)
    d = km * 1e3 / R
    p1, l1 = np.radians(LAT0), np.radians(LON0)
    rows = E1 - (np.arange(2 * H) + 0.5) / (2 * H) * (E1 - E0)  # ray elevations, top first
    img = np.zeros((H, W, 4), np.float32)
    for c0 in range(0, 2 * W, 256):  # columns in chunks, to keep memory down
        b = np.radians(B0 + (np.arange(c0, min(c0 + 256, 2 * W)) + 0.5) / (2 * W) * (B1 - B0))[:, None]
        lat = np.arcsin(np.sin(p1) * np.cos(d) + np.cos(p1) * np.sin(d) * np.cos(b))
        lon = l1 + np.arctan2(np.sin(b) * np.sin(d) * np.cos(p1), np.cos(d) - np.sin(p1) * np.sin(lat))
        alt, shade = sample(t, np.degrees(lat), np.degrees(lon))
        e = np.degrees(np.arctan((alt - EYE - (1 - K) * (km * 1e3) ** 2 / (2 * R)) / (km * 1e3)))
        top = np.maximum.accumulate(e, axis=1)  # a ray at elevation r first meets the ground where this reaches r
        hit = np.array([np.searchsorted(m, rows) for m in top])  # (columns, rows); len(km) = no hit
        ok = (hit > 0) & (hit < len(km))  # 0: the ground at NEAR, a cut, not a ridge; the map's fogged land shows there
        i = np.minimum(hit, len(km) - 1)
        k = km[i]
        g = np.clip((alt[np.arange(len(b))[:, None], i] - 1000) / 2600, 0, 1)
        texel = np.stack([shade[np.arange(len(b))[:, None], i], g, np.minimum(0.85, 0.3 + k / 300), np.ones_like(k)], -1) * ok[..., None]
        # 2 x 2 rays per texel, premultiplied by coverage
        texel = texel.reshape(len(b) // 2, 2, H, 2, 4).mean((1, 3))
        img[:, c0 // 2:c0 // 2 + len(b) // 2] = texel.transpose(1, 0, 2)
    a = img[..., 3:]
    img[..., :3] = np.where(a > 0, img[..., :3] / np.maximum(a, 1e-6), 0)
    for y in range(H - 2, -1, -1):  # the sky's texels take the ridge's data below them, so filtering leaves no dark rim
        img[y, :, :3] = np.where(a[y] > 0, img[y, :, :3], img[y + 1, :, :3])
    assert img[int(H * (E1 - 0.5) / (E1 - E0)), W // 2, 3] == 1 and img[0, :, 3].max() == 0, "mountains at 0.5 degrees in the middle, clear sky at the top"
    out = ROOT / "data" / "horizon.png"
    Image.fromarray(np.round(img * 255).astype(np.uint8), "RGBA").save(out, optimize=True)
    print(out, out.stat().st_size, "bytes")


if __name__ == "__main__":
    main()
