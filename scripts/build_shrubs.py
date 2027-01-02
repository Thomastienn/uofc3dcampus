"""Shrubs and hedges of the campus core from LiDAR and the aerial -> data/shrubs.json (viewer/bake/ground.ts, on High).

Usage: python3 scripts/build_shrubs.py   (reads data/terrain.json, data/ref/canopy.npy, which scripts/fetch_trees.py keeps,
                                          and the aerial as it was taken: its tiles in local/sat_tiles, fetched if missing)

A 1 m cell of the canopy (NRCan HRDEM, LiDAR 2020) LOW to HIGH m over the ground, with nothing taller than EDGE beside it (the rim of
a tree or a roof), where the aerial shows dark green: not a car, a wall, a railing or a mown lawn. One shrub per SPACE m of them, the
tallest cells first. viewer/bake/ground.ts drops those that are not on grass. What species they are no source says.
"""

import json
from datetime import date
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage as nd

import build_layout
import fetch_satellite

DATA = Path(__file__).resolve().parent.parent / "data"
CORE = (-850, -870, 1500, 1720)  # world x, z, width, height: CORE_RECT in fetch_satellite.py
LOW, HIGH, EDGE = 0.6, 2.6, 3.2  # m
DARK = 0.1  # most linear brightness: lawns are lighter
MIN_CELLS = 2  # one lone cell is a bin or a sign
SPACE = 1.6  # m


def leafy(rgb):
    """Where an sRGB picture (0..1) is the dark green of leaves."""
    lin = np.where(rgb <= 0.04045, rgb / 12.92, ((rgb + 0.055) / 1.055) ** 2.4)
    r, g, b = np.moveaxis(rgb, -1, 0)
    return (g > r) & (g > 1.08 * b) & (lin @ [0.2126, 0.7152, 0.0722] < DARK)


def shrubs(canopy, green):
    """Rows and columns of the shrubs in a canopy grid (m, 1 m cells), tallest first."""
    low = (canopy > LOW) & (canopy < HIGH) & (nd.maximum_filter(canopy, 3) < EDGE) & green
    lab, n = nd.label(low)
    low &= np.isin(lab, np.nonzero(nd.sum(low, lab, np.arange(1, n + 1)) >= MIN_CELLS)[0] + 1)
    out, taken = [], np.zeros(canopy.shape, bool)
    r = int(SPACE)
    for j, i in sorted(zip(*np.nonzero(low)), key=lambda c: -canopy[c]):
        if not taken[j, i]:
            taken[max(0, j - r):j + r + 1, max(0, i - r):i + r + 1] = True
            out.append((int(j), int(i)))
    return out


def main():
    t = json.loads((DATA / "terrain.json").read_text())
    x0, z0, w, h = CORE
    j0, i0 = int(z0 - t["z0"]), int(x0 - t["x0"])
    canopy = np.load(DATA / "ref" / "canopy.npy")[j0:j0 + h, i0:i0 + w]
    photo = fetch_satellite.core_photo().resize((w, h), Image.BOX)
    r, lat0 = build_layout.EARTH_R, np.radians(build_layout.LAT0)
    rows = [[round(float(build_layout.LAT0 - np.degrees((z0 + j + 0.5) / r)), 6),
             round(float(build_layout.LON0 + np.degrees((x0 + i + 0.5) / (r * np.cos(lat0)))), 6), round(float(canopy[j, i]), 1)]
            for j, i in shrubs(canopy, leafy(np.asarray(photo) / 255))]
    doc = {"source": "NRCan HRDEM 1 m DSM - DTM (LiDAR Calgary West 2020), Open Government Licence - Canada; told from cars and walls by "
                     "their green in the aerial (Esri World Imagery, before scripts/delight.py)",
           "built": date.today().isoformat(), "note": "shrubs: [lat, lon, height m]; found by a rule, not surveyed: some are missing or wrong",
           "shrubs": rows}
    (DATA / "shrubs.json").write_text(json.dumps(doc, separators=(",", ":")))
    print(f"wrote data/shrubs.json: {len(rows)} shrubs, height median {np.median([s[2] for s in rows]):.1f} m")


if __name__ == "__main__":
    main()
