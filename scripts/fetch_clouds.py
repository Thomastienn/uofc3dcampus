"""A photographed sky -> data/clouds/{high,medium}.webp, the clouds the viewer draws (viewer src/lighting/clouds.ts).

Usage: python3 scripts/fetch_clouds.py   (needs opencv-python, numpy and Pillow; downloads 21 MB)

Source: Poly Haven, "Kloofendal 48d Partly Cloudy (Pure Sky)" by Greg Zaal and Jarod Guest, CC0,
https://polyhaven.com/a/kloofendal_48d_partly_cloudy_puresky
Only the clouds are kept, not the photo's colours: g is how much of the sky a texel's cloud covers, r (= b) that times how
bright the cloud is there (0.35 its darkest base .. 1 its sunlit side), so both blend right between texels. Columns go round
the horizon with the photo's sun in the middle one; row 0 is the zenith, and a texel v up from the last row stands
90 * v^1.5 degrees over the horizon, as a level view shows the lowest 15 degrees.
"""

from pathlib import Path
from urllib.request import Request, urlopen

import cv2
import numpy as np
from PIL import Image

OUT = Path(__file__).resolve().parent.parent / "data" / "clouds"
URL = "https://dl.polyhaven.org/file/ph-assets/HDRIs/hdr/4k/kloofendal_48d_partly_cloudy_puresky_4k.hdr"
SIZES = {"high": (4096, 1024, 72), "medium": (2048, 512, 66)}  # width, height, WebP quality
LUMA = np.array([0.2126, 0.7152, 0.0722], np.float32)


def step(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def blur(a, sigma):
    """Gaussian blur of a panorama: wraps round the sides, holds at top and bottom."""
    pad = int(3 * sigma)
    a = np.pad(np.pad(a, ((0, 0), (pad, pad)), "wrap"), ((pad, pad), (0, 0)), "edge")
    return cv2.GaussianBlur(a, (0, 0), sigma)[pad:-pad, pad:-pad]


def clouds(sky):
    """(cover, brightness) of a sky's upper half, linear RGB."""
    h, w, _ = sky.shape
    light = sky @ LUMA
    row, col = np.unravel_index(light.argmax(), light.shape)
    sky, light = np.roll(sky, w // 2 - col, 1), np.roll(light, w // 2 - col, 1)
    up = 90 - (np.arange(h) + 0.5) * 90 / h
    # clear air is blue, less so low down and round the sun: its red over blue, by height and angle from the sun, is the
    # least seen there; clouds are redder
    red = sky[..., 0] / np.maximum(sky[..., 2], 1e-4)
    e, a = np.radians(up)[:, None], np.radians((np.arange(w) + 0.5) * 360 / w - 180)[None]
    s = np.radians(up[row])
    off = np.degrees(np.arccos(np.clip(np.sin(e) * np.sin(s) + np.cos(e) * np.cos(s) * np.cos(a), -1, 1)))
    clear = np.zeros((30, 18), np.float32)
    i, j = np.broadcast_to((up // 3).astype(int)[:, None], red.shape), (off // 10).astype(int).clip(0, 17)
    for y in range(30):
        cap = np.interp(y * 3 + 1.5, [0, 6, 14, 25, 90], [0.72, 0.6, 0.44, 0.36, 0.42])
        for x in range(18):
            v = red[(i == y) & (j == x)]
            clear[y, x] = min(np.percentile(v, 8), cap) if v.size > 50 else cap
    clear = cv2.GaussianBlur(clear, (0, 0), 1)
    base = cv2.remap(clear, (off / 10 - 0.5).astype(np.float32), np.broadcast_to((up / 3 - 0.5)[:, None], off.shape).astype(np.float32), cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
    cover = step(0.0, 0.42, (red - base) * np.interp(up, [0, 12, 25], [1.5, 1.2, 1])[:, None])
    cover *= step(1.5, 6, up)[:, None] * step(3, 9, off)  # without the photo's own haze and glare: the app has its own
    # brightness against the cloud's surroundings, so the glare round the sun does not stay in the picture
    light = np.minimum(light, 3)
    # a thin edge shows the dark sky behind it: it takes its brightness from the cloud beside it
    near = blur(light * cover**3, 5) / np.maximum(blur(cover**3, 5), 1e-4)
    light = near + (light - near) * cover**2
    mean = blur(light * cover, 90) / np.maximum(blur(cover, 90), 1e-3)
    return cover, 0.35 + 0.65 * step(0.45, 1.6, light / np.maximum(mean, 1e-3))


def main():
    sky = cv2.imdecode(np.frombuffer(urlopen(Request(URL, headers={"User-Agent": "Mozilla/5.0"})).read(), np.uint8), cv2.IMREAD_UNCHANGED)[..., ::-1]
    h, w = sky.shape[0] // 2, sky.shape[1]
    cover, bright = clouds(sky[:h].astype(np.float32))
    v = 1 - (np.arange(h) + 0.5) / h
    rows = np.broadcast_to(((1 - v**1.5) * h - 0.5)[:, None], (h, w)).astype(np.float32)
    cols = np.broadcast_to(np.arange(w, dtype=np.float32), (h, w))
    lit, cover = (cv2.remap(m.astype(np.float32), cols, rows, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE) for m in (cover * bright, cover))
    OUT.mkdir(exist_ok=True)
    for name, (tw, th, q) in SIZES.items():
        im = Image.fromarray((np.dstack([lit, cover, lit]) * 255).round().astype(np.uint8)).resize((tw, th), Image.LANCZOS)
        im.save(OUT / f"{name}.webp", quality=q, method=6)
        print(name, im.size, (OUT / f"{name}.webp").stat().st_size)


if __name__ == "__main__":
    main()
