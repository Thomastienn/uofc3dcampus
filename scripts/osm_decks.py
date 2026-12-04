"""Bridge deck heights for the OSM walkways in data/osm_paths.json, from NRCan HRDEM 1 m LiDAR DSM (first return,
Calgary West 2020, Open Government Licence - Canada). Sets "deck" on every elevated way (nav_campus.elevated, not indoor):
the deck surface in m above sea level at DECK_STEP-even points from its first node to its last, null where unread.

Usage: python3 scripts/osm_decks.py   (updates data/osm_paths.json in place; fetch_osm.py paths calls deck() too)
Needs rasterio; reads only windows of the cloud-optimised mosaic over HTTP. build_graph.py (nav_campus) lifts the walkway
nodes on a bridge onto this deck.
"""

import json
import math
import os
from pathlib import Path

import numpy as np

from nav_campus import elevated

ROOT = Path(__file__).resolve().parent.parent
DSM = "/vsicurl/https://canelevation-dem.s3.ca-central-1.amazonaws.com/hrdem-mosaic-1m/3_3-mosaic-1m-dsm.tif"
DECK_STEP = 1.0  # m between deck points
ROUGH = 0.5  # m, std of the 3 x 3 m DSM cells around a point past which it reads trees or railings, not a deck
REACH = 3  # points: a deck point is the lowest smooth reading within this many points either side (drops roofs over its ends)
SLOPE = 1.0  # m rise per m run a deck never exceeds (steps are ~0.6): a roof or canopy over an end reads as a jump


def profile(z, ok):
    """Deck points from DSM readings z (smooth where ok): lowest smooth reading within REACH points, None if none,
    then lowered where it rises faster than SLOPE from another deck point."""
    out = []
    for i in range(len(z)):
        near = [z[j] for j in range(max(0, i - REACH), min(len(z), i + REACH + 1)) if ok[j]]
        out.append(round(float(min(near)), 1) if near else None)
    for order in (range(len(out)), range(len(out) - 1, -1, -1)):
        last = None  # (index, height) of the deck point last passed
        for i in order:
            if out[i] is not None:
                if last:
                    out[i] = min(out[i], round(last[1] + SLOPE * DECK_STEP * abs(i - last[0]), 1))
                last = (i, out[i])
    return out


def deck(ways):
    """Set "deck" on the elevated ways (see the module doc). Ways off the DSM get only nulls."""
    import rasterio
    from rasterio.warp import transform
    from rasterio.windows import from_bounds
    os.environ.setdefault("GDAL_DISABLE_READDIR_ON_OPEN", "EMPTY_DIR")
    with rasterio.open(DSM) as src:
        for w in ways:
            if not elevated(w) or w.get("indoor") == "yes":
                continue
            xs, ys = transform("EPSG:4326", src.crs, [p[1] for p in w["ring"]], [p[0] for p in w["ring"]])
            seg = [math.hypot(xs[i] - xs[i - 1], ys[i] - ys[i - 1]) for i in range(1, len(xs))]
            n = max(2, math.ceil(sum(seg) / DECK_STEP) + 1)
            at = np.linspace(0, sum(seg), n)
            cum = np.concatenate([[0], np.cumsum(seg)])
            px, py = np.interp(at, cum, xs), np.interp(at, cum, ys)
            win = from_bounds(px.min() - 3, py.min() - 3, px.max() + 3, py.max() + 3, src.transform).round_offsets().round_lengths()
            a = src.read(1, window=win, boundless=True, fill_value=src.nodata).astype(float)
            a[a == src.nodata] = np.nan
            col, row = ~src.window_transform(win) * (px, py)
            z, ok = [], []
            for r, c in zip(row.astype(int), col.astype(int)):
                cells = a[max(r - 1, 0):r + 2, max(c - 1, 0):c + 2]
                good = cells.size == 9 and not np.isnan(cells).any()
                z.append(float(np.median(cells)) if good else 0.0)
                ok.append(good and cells.std() < ROUGH)
            w["deck"] = profile(z, ok)


if __name__ == "__main__":
    f = ROOT / "data" / "osm_paths.json"
    doc = json.loads(f.read_text())
    deck(doc["ways"])
    f.write_text(json.dumps(doc, separators=(",", ":")))
    print("deck heights on", sum("deck" in w for w in doc["ways"]), "ways of data/osm_paths.json")
