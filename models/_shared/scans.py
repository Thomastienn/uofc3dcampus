"""Photographed surfaces for High's walls and roofs (viewer/src/campus/exteriors/scans.ts), from CC0 scans (TRIM.md, Scans).

    python3 models/_shared/scans.py <an empty folder to download into>

Writes viewer/src/campus/exteriors/scans.webp, 1024 x 4096, one square per layer: smooth concrete, pebbled concrete, gravel (red and
green: the slope along x and up, 128 flat; blue: brightness over its own broad mean, 128 the mean, so a wall keeps its colour and no
stain comes back with every tile), then stains (how dark: red and green two rain runs hung from the top, blue dirt splashed up from the foot).
"""

import io
import json
import os
import sys
import urllib.request
import zipfile

import numpy as np
from PIL import Image

N = 1024
SURFACES = ["concrete_wall_008", "gravel_concrete_02", "gravel_floor_02"]  # Poly Haven: the order of LAYER in scans.ts
STAINS = ["Leaking004", "Leaking001", "Leaking008"]  # ambientCG
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../viewer/src/campus/exteriors/scans.webp")


def get(url, name):
    path = os.path.join(sys.argv[1], name)
    if not os.path.exists(path):
        with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})) as r, open(path, "wb") as f:
            f.write(r.read())
    return path


def grey(source):
    return np.asarray(Image.open(source).convert("L").resize((N, N), Image.LANCZOS), float)


def broad(a, r):
    """a blurred over a share r of its width, wrapping round as the scans tile."""
    f = np.fft.fftfreq(N)
    return np.fft.ifft2(np.fft.fft2(a) * np.exp(-2 * (np.pi * r * N) ** 2 * (f[:, None] ** 2 + f[None] ** 2))).real


def surface(name):
    files = json.load(open(get(f"https://api.polyhaven.com/files/{name}", f"{name}.json")))
    pick = lambda kind: get(files[kind]["1k"]["jpg"]["url"], f"{name}_{kind}.jpg")
    tone = grey(pick("Diffuse"))
    bend = np.asarray(Image.open(pick("nor_gl")).convert("RGB").resize((N, N), Image.LANCZOS), float)
    return np.dstack([bend[..., 0] - bend[..., 0].mean() + 128, bend[..., 1] - bend[..., 1].mean() + 128, 128 * tone / broad(tone, 0.05)])


def stain(name):
    with zipfile.ZipFile(get(f"https://ambientcg.com/get?file={name}_1K-PNG.zip", f"{name}.zip")) as z:
        return grey(io.BytesIO(z.read(f"{name}_1K-PNG_Opacity.png")))


img = np.vstack([*map(surface, SURFACES), np.dstack([*map(stain, STAINS)])])
Image.fromarray(np.clip(img, 0, 255).astype(np.uint8)).save(OUT, quality=80, method=6, use_sharp_yuv=True)
print(OUT, os.path.getsize(OUT))
