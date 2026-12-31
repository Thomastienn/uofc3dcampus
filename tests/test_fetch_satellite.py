import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "scripts"))
import fetch_satellite as fs  # noqa: E402


def test_paint_sites_covers_the_site_and_nothing_else(tmp_path, monkeypatch):
    square = lambda x, z, r: [fs.to_latlon(x + a * r, z + b * r) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    site = {"earth": [square(100, -50, 20)], "paved": [], "roofs": [square(100, -50, 8)]}
    (tmp_path / "worksites_manual.json").write_text(json.dumps({"sites": [site]}))
    monkeypatch.setattr(fs, "DATA", tmp_path)
    # 200 x 200 m from (0, -150) at 2 px a metre: the site's middle is pixel (200, 200)
    out = fs.paint_sites(Image.new("RGB", (400, 400), (0, 0, 255)), 0, -150, 200)
    near = lambda at, key: all(abs(a - b) <= 40 for a, b in zip(out.getpixel(at), fs.SITE_PAINT[key][0]))
    assert near((200, 200), "roofs") and near((170, 200), "earth") and near((200, 230), "earth")
    assert out.getpixel((150, 200)) == out.getpixel((200, 250)) == (0, 0, 255)


def test_the_far_aerial_shows_the_land_the_sharp_one_shows():
    """Its quarters were once swapped: Nose Hill lay south-west of campus."""
    images, t = fs.DATA / "images", json.loads((fs.DATA / "terrain.json").read_text())
    x0, z0, w, h = t["x0"] + 8, t["z0"] + 8, (t["nx"] - 1) * 16, (t["nz"] - 1) * 16
    fx, fz, fw, fh = -6679, -6730, 13358, 13393  # SAT_FAR_RECT in viewer/src/map/ground/satellite.ts
    far, sharp = Image.open(images / "satellite_far.webp").convert("L"), Image.open(images / "satellite_hi.webp").convert("L")
    grey = lambda im, box: np.asarray(im.resize((60, 60), Image.BOX, box=box), float).ravel()
    for quarter in ((x0, z0, 0, 0), (0, z0, x0 + w, 0), (x0, 0, 0, z0 + h), (0, 0, x0 + w, z0 + h)):
        a, b, c, d = quarter
        there = grey(sharp, ((a - x0) / w * sharp.width, (b - z0) / h * sharp.height, (c - x0) / w * sharp.width, (d - z0) / h * sharp.height))
        here = grey(far, ((a - fx) / fw * far.width, (b - fz) / fh * far.height, (c - fx) / fw * far.width, (d - fz) / fh * far.height))
        assert np.corrcoef(there, here)[0, 1] > 0.8, quarter
