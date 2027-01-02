"""aerial.py x0 z0 x1 z1 out.jpg [scale] [grid] [nomarks]   The City's aerial of September 2026 (0.09 m/px), cropped in app world metres
(x east, z south), with a labelled grid every 10 m and cyan marks where the map has placed a prop or detail (data/bin/scenery.bin).
The photos are free to view, not to redistribute: tiles are cached in the main checkout's git-ignored local/aerial/tiles/, for all worktrees.
A magenta tile could not be read; it is tried again next time."""
import gzip
import io
import json
import math
import os
import struct
import subprocess
import sys
import tempfile
import time
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[2]
MAIN = Path(subprocess.check_output(["git", "-C", ROOT, "worktree", "list", "--porcelain"], text=True).split("\n")[0].removeprefix("worktree "))
TILES = MAIN / "local/aerial/tiles"
Z = 20
URL = "https://tiles.arcgis.com/tiles/AVP60cs0Q9PEA8rH/arcgis/rest/services/Pictometry_Calgary_Web_2026/MapServer/tile/%d/%d/%d"
YELLOW, CYAN = (255, 255, 0), (0, 255, 255)


def pixel(x, z):
    """World metres to web map pixels at zoom Z."""
    lat, lon = math.radians(51.078 - z / 111195.1), -114.13 + x / 69859.6
    n = 256 * 2**Z
    return (lon + 180) / 360 * n, (1 - math.asinh(math.tan(lat)) / math.pi) / 2 * n


def tile(at):
    x, y = at
    file = TILES / f"{Z}_{x}_{y}.jpg"
    if file.exists():
        return at, Image.open(file).convert("RGB")
    for _ in range(3):
        try:
            data = urllib.request.urlopen(URL % (Z, y, x), timeout=20).read()
            image = Image.open(io.BytesIO(data)).convert("RGB")  # decodes it all: an error page or half a picture is not kept
            break
        except Exception as e:
            error = e
            time.sleep(1)
    else:
        print(f"aerial.py: tile {x},{y} not read: {error}", file=sys.stderr)
        return at, Image.new("RGB", (256, 256), (255, 0, 255))
    # under its name only once whole: several agents read and write this folder at once
    with tempfile.NamedTemporaryFile(dir=TILES, delete=False) as f:
        f.write(data)
    os.replace(f.name, file)
    return at, image


def crop(x0, z0, x1, z1):
    TILES.mkdir(parents=True, exist_ok=True)
    (a, b), (c, d) = pixel(x0, z0), pixel(x1, z1)
    tiles = [(i, j) for i in range(int(a // 256), int(c // 256) + 1) for j in range(int(b // 256), int(d // 256) + 1)]
    im = Image.new("RGB", (int(c - a), int(d - b)))
    with ThreadPoolExecutor(6) as pool:
        for (i, j), t in pool.map(tile, tiles):
            im.paste(t, (int(i * 256 - a), int(j * 256 - b)))
    return im


def marks():
    """(kind, x, z) of each prop and detail this worktree's bake has placed; none before a bake."""
    file = ROOT / "data/bin/scenery.bin"
    if not file.exists():
        return []
    b = gzip.decompress(file.read_bytes())
    head = json.loads(b[4 : 4 + struct.unpack("<I", b[:4])[0]])
    return [(kind, v[i], v[i + 1]) for of in (head["props"], head["details"]) for kind, v in of.items() if kind != "plug_post" for i in range(0, len(v), 3)]


def draw(im, x0, z0, x1, z1, grid=10, placed=()):
    """Draws the grid and the marks on a crop of that box."""
    d, font = ImageDraw.Draw(im, "RGBA"), ImageFont.load_default(13)
    sx, sz = im.width / (x1 - x0), im.height / (z1 - z0)
    edge = {"font": font, "stroke_width": 2, "stroke_fill": (0, 0, 0)}
    for v in range(math.ceil(x0 / grid) * grid, int(x1) + 1, grid):
        d.line([((v - x0) * sx, 0), ((v - x0) * sx, im.height)], fill=(*YELLOW, 60))
        d.text(((v - x0) * sx + 2, 2), str(v), fill=YELLOW, **edge)
    for v in range(math.ceil(z0 / grid) * grid, int(z1) + 1, grid):
        d.line([(0, (v - z0) * sz), (im.width, (v - z0) * sz)], fill=(*YELLOW, 60))
        d.text((2, (v - z0) * sz + 2), str(v), fill=YELLOW, **edge)
    for kind, x, z in placed:
        if x0 < x < x1 and z0 < z < z1:
            px, py = (x - x0) * sx, (z - z0) * sz
            d.ellipse([px - 5, py - 5, px + 5, py + 5], outline=CYAN, width=2)
            d.text((px + 6, py - 7), kind, fill=CYAN, **edge)


if __name__ == "__main__":
    if len(sys.argv) < 6:
        sys.exit(__doc__)
    args = [a for a in sys.argv[1:] if a != "nomarks"]
    box, out = tuple(map(float, args[:4])), args[4]
    scale = float(args[5]) if len(args) > 5 else 1
    im = crop(*box)
    im = im.resize((int(im.width * scale), int(im.height * scale)), Image.LANCZOS)
    draw(im, *box, int(args[6]) if len(args) > 6 else 10, [] if "nomarks" in sys.argv else marks())
    im.save(out, quality=88)
    print(out, im.size)
