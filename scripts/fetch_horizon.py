"""The Rockies' skyline as seen from campus -> data/horizon.json (viewer life/light/horizon.ts paints it into the sky).

Usage: python3 scripts/fetch_horizon.py   (needs rasterio: pip install rasterio)

Source: Copernicus DEM GLO-90 (90 m), read over HTTP from the AWS open data bucket. Credit: produced using Copernicus
WorldDEM-30 (c) DLR e.V. 2010-2014 and (c) Airbus Defence and Space GmbH 2014-2018, provided under COPERNICUS by the
European Union and ESA.
For each bearing (every STEP degrees, B0..B1, clockwise from north), rays are marched out from campus; in each distance
band (BANDS, km) the highest apparent elevation (earth curve less refraction) and its distance are kept, so the viewer
can draw the ranges as layers, the far ones hazier. Output: {"b0", "step", "bands": [{"e": [millidegrees], "km": [...]}]}.
"""

import json
from pathlib import Path

import numpy as np
import rasterio

ROOT = Path(__file__).resolve().parent.parent
LAT0, LON0 = 51.078, -114.13  # build_layout.py origin
EYE = 1110 + 30  # m above sea level: campus ground, and a little up, as the map camera is
R = 6371008.8
K = 0.13  # refraction
B0, B1, STEP = 195.0, 305.0, 0.05
BANDS = [(25, 40), (40, 55), (55, 70), (70, 90), (90, 140)]
DS = 0.09  # km between samples along a ray
URL = "/vsicurl/https://copernicus-dem-90m.s3.amazonaws.com/Copernicus_DSM_COG_30_{0}_00_{1}_00_DEM/Copernicus_DSM_COG_30_{0}_00_{1}_00_DEM.tif"


def tiles():
    """(lat, lon) of each tile's south-west corner -> (heights, transform)."""
    out = {}
    for lat in (49, 50, 51):
        for lon in (-117, -116, -115):
            with rasterio.open(URL.format(f"N{lat:02d}", f"W{-lon:03d}")) as f:
                out[(lat, lon)] = (f.read(1).astype(np.float32), f.transform)
                print("tile", lat, lon, out[(lat, lon)][0].shape)
    return out


def heights(t, lat, lon):
    """DEM heights at lat, lon arrays (nearest sample), 0 off the tiles."""
    h = np.zeros(lat.shape, np.float32)
    for (la, lo), (a, tr) in t.items():
        m = (lat >= la) & (lat < la + 1) & (lon >= lo) & (lon < lo + 1)
        col = np.clip(((lon[m] - tr.c) / tr.a).astype(int), 0, a.shape[1] - 1)
        row = np.clip(((lat[m] - tr.f) / tr.e).astype(int), 0, a.shape[0] - 1)
        h[m] = a[row, col]
    return h


def main():
    t = tiles()
    bearing = np.radians(np.arange(B0, B1 + STEP / 2, STEP))[:, None]
    km = np.arange(BANDS[0][0], BANDS[-1][1], DS)[None, :]
    d = km * 1e3 / R
    p1, l1 = np.radians(LAT0), np.radians(LON0)
    lat = np.arcsin(np.sin(p1) * np.cos(d) + np.cos(p1) * np.sin(d) * np.cos(bearing))
    lon = l1 + np.arctan2(np.sin(bearing) * np.sin(d) * np.cos(p1), np.cos(d) - np.sin(p1) * np.sin(lat))
    alt = heights(t, np.degrees(lat), np.degrees(lon))
    e = np.degrees(np.arctan((alt - EYE - (1 - K) * (km * 1e3) ** 2 / (2 * R)) / (km * 1e3)))
    bands = []
    for lo, hi in BANDS:
        m = (km[0] >= lo) & (km[0] < hi)
        i = np.argmax(e[:, m], axis=1)
        bands.append({"e": np.round(e[:, m][np.arange(len(i)), i] * 1000).astype(int).tolist(),
                      "km": np.round(km[0, m][i]).astype(int).tolist()})
        print(f"{lo}-{hi} km: max {max(bands[-1]['e']) / 1000:.2f} deg")
    out = ROOT / "data" / "horizon.json"
    out.write_text(json.dumps({"b0": B0, "step": STEP, "bands": bands}, separators=(",", ":")))
    print(out, out.stat().st_size, "bytes")


if __name__ == "__main__":
    main()
