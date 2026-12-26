import json
import sys
from pathlib import Path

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
