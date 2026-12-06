"""Esri World Imagery z20 crops over the main campus, gridded for marking lamp poles by eye -> local/lamps/ (not committed).

Each crop is CROP x CROP tiles (256 px each, ~0.15 m/px) with a labelled grid every 128 px. A pole is marked by its pixel
(x, y) at the foot of its shadow; px_to_latlon() turns that back into WGS84. Used by scripts/fetch_lamps.py.
Usage: python3 scripts/lamp_crops.py [lat0 lon0 lat1 lon1]
"""
import json
import math
import subprocess
import sys
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

Z = 20
CROP = 4  # tiles per side: 1024 px, ~95 m
# the main checkout's local/ (shared by worktrees): git-common-dir is <main>/.git
OUT = Path(subprocess.check_output(["git", "rev-parse", "--path-format=absolute", "--git-common-dir"], text=True).strip()).parent / "local" / "lamps"
FONT = "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"
URL = "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
BOX = (51.0742, -114.1412, 51.0822, -114.1195)  # campus inside the city-lit perimeter roads


def tile(lat, lon):
    n = 2 ** Z
    return (lon + 180) / 360 * n, (1 - math.asinh(math.tan(math.radians(lat))) / math.pi) / 2 * n


def px_to_latlon(tx0, ty0, x, y):
    """Pixel (x, y) in the crop whose top-left tile is (tx0, ty0) -> [lat, lon]."""
    n = 2 ** Z
    fx, fy = tx0 + x / 256, ty0 + y / 256
    return [round(math.degrees(math.atan(math.sinh(math.pi * (1 - 2 * fy / n)))), 7), round(fx / n * 360 - 180, 7)]


def get(t):
    x, y = t
    p = OUT / "tiles" / f"{x}_{y}.jpg"
    if not p.exists():
        req = urllib.request.Request(URL.format(z=Z, x=x, y=y), headers={"User-Agent": "campus-viewer-survey"})
        p.write_bytes(urllib.request.urlopen(req, timeout=30).read())
    return p


def main(box=BOX):
    (OUT / "tiles").mkdir(parents=True, exist_ok=True)
    (OUT / "crops").mkdir(exist_ok=True)
    x0, y0 = map(int, tile(box[2], box[1]))
    x1, y1 = map(int, tile(box[0], box[3]))
    crops = {}
    for ty in range(y0, y1 + 1, CROP):
        for tx in range(x0, x1 + 1, CROP):
            ts = [(tx + i, ty + j) for j in range(CROP) for i in range(CROP)]
            with ThreadPoolExecutor(4) as ex:
                paths = list(ex.map(get, ts))
            name = f"c{tx}_{ty}"
            dst = OUT / "crops" / f"{name}.jpg"
            if not dst.exists():
                grid = []
                for k in range(128, CROP * 256, 128):
                    grid += ["-draw", f"line {k},0 {k},{CROP * 256}", "-draw", f"line 0,{k} {CROP * 256},{k}"]
                labels = []
                for k in range(0, CROP * 256, 128):
                    labels += ["-annotate", f"+{k + 2}+12", str(k), "-annotate", f"+2+{k + 12}", str(k)]
                rows = [a for j in range(CROP) for a in ("(", *map(str, paths[j * CROP:(j + 1) * CROP]), "+append", ")")]
                subprocess.run(["magick", *rows, "-append", "-stroke", "#ff00ff60", "-strokewidth", "1", *grid, "-stroke", "none",
                                "-fill", "#ff00ff", "-font", FONT, "-pointsize", "11", *labels, "-quality", "88", dst], check=True)
            crops[name] = {"tile": [tx, ty], "sw": px_to_latlon(tx, ty, 0, CROP * 256), "ne": px_to_latlon(tx, ty, CROP * 256, 0)}
    (OUT / "crops.json").write_text(json.dumps(crops, indent=1))
    print(len(crops), "crops ->", OUT / "crops")


if __name__ == "__main__":
    main(tuple(map(float, sys.argv[1:5])) if len(sys.argv) == 5 else BOX)
