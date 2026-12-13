"""Ground photos as GPU-compressed mip chains (BC7, 1 byte per pixel), one square texture per tier. Also small masks."""
import json
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import etcpak
import numpy as np
from PIL import Image
sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "pipeline"))
from config import CACHE, FULL_HALF, ROOT, TIERS
Image.MAX_IMAGE_PIXELS = None
DATA = ROOT / "web" / "data"; DATA.mkdir(parents=True, exist_ok=True)
SIZE = {"core": 16000, "sharp": 16384, "mid": 13400, "far": 8568}
ROWS = 256
meta = {}


def bc7(a):
    """RGB or RGBA rows (height a multiple of 4) -> BC7 blocks."""
    h, w, k = a.shape; r = np.full((h, w, 4), 255, "u1"); r[..., :k] = a
    p = etcpak.BC7CompressBlockParams()
    return etcpak.compress_bc7(r.tobytes(), w, h, p)


def encode(name, im, pool):
    lv, off = [], 0
    with open(DATA / f"{name}.bc7", "wb") as f:
        while True:
            a = np.asarray(im); h, w = a.shape[:2]
            a = np.pad(a, ((0, -h % 4), (0, -w % 4), (0, 0)), "edge")
            for b in pool.map(bc7, (a[y:y + ROWS] for y in range(0, a.shape[0], ROWS))):
                f.write(b)
            size = ((h + 3) // 4) * ((w + 3) // 4) * 16; lv.append([w, h, off, size]); off += size
            assert f.tell() == off, (name, w, h, f.tell(), off)
            if max(w, h) == 1:
                break
            im = Image.merge(im.mode, [b.resize((max(1, w // 2), max(1, h // 2)), Image.BOX) for b in im.split()])  # band by band: PIL would weigh a mask's colours by its alpha
    meta[name] = dict(levels=lv, half=TIERS[name][0] if name in TIERS else 0); print(name, lv[0][:2], off >> 20, "MB", flush=True)


def masks(name, a, pool):
    """Land classes, one per channel. One pixel more on each side where the size is no multiple of 4, as some GPUs ask for: flat_mid then spans 6703 m (surface.glsl.js)."""
    encode(name, Image.fromarray(np.pad(a, ((1, 1), (1, 1), (0, 0)), "edge") if a.shape[0] % 4 else a, "RGBA"), pool)


def stitched(t):
    n = SIZE[t]; k = TIERS[t][3]; c = [round(n * i / k) for i in range(k + 1)]; out = Image.new("RGB", (n, n))
    for j in range(k):
        for i in range(k):
            im = Image.open(CACHE / f"img_{t}_{i}{j}.jpg").convert("RGB"); s = (c[i + 1] - c[i], c[j + 1] - c[j])
            out.paste(im if im.size == s else im.resize(s, Image.LANCZOS), (c[i], c[j]))
    return out


if __name__ == "__main__":
    with ThreadPoolExecutor(8) as pool:
        for t in sys.argv[1:] or SIZE:
            encode(t, stitched(t), pool)
        for m in ("concrete", "brick", "gravel", "stucco"):
            for k in ("diff", "nor"):
                encode(f"{m}_{k}", Image.open(CACHE / "assets" / f"{m}_{k}.jpg").convert("RGB"), pool)
        # land classes from the map (0 other, 1 grass, 2 wood, 3 paved, 4 water), 0.5 m campus and 3 m city
        pal = {(112, 146, 82): 1, (84, 120, 66): 2, (112, 113, 116): 3, (70, 72, 77): 3, (190, 184, 172): 3, (96, 88, 82): 3, (74, 122, 158): 4}
        for nm, half, n in (("flat_sharp", 1700, 6800), ("flat_mid", FULL_HALF, 4466)):
            a = np.asarray(Image.open(CACHE / f"{nm}.png").convert("RGB").resize((n, n), Image.NEAREST)).astype("u4"); key = a[..., 0] << 16 | a[..., 1] << 8 | a[..., 2]; o = np.zeros(key.shape, "u1")
            for (r, g, b), i in pal.items():
                o[key == (r << 16 | g << 8 | b)] = i
            masks(nm, np.dstack([(o == 1) * 255, (o == 2) * 255, (o == 3) * 255, (o == 4) * 255]).astype("u1"), pool)
            print(nm, n, np.bincount(o.ravel(), minlength=5))
    old = json.load(open(DATA / "photo.json")) if (DATA / "photo.json").exists() else {}
    json.dump({**old, **meta}, open(DATA / "photo.json", "w"))
