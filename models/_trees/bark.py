"""Bark of the grown trees (viewer/src/map/ground/grown/bark.ts), from CC0 scans by Poly Haven (SOURCES.md).

    python3 models/_trees/bark.py <folder with <name>_diff_1k.jpg and <name>_disp_1k.jpg>

Writes viewer/src/map/ground/grown/bark.webp, grey, 1024 x 1536: a row of 512 px per bark, on the left its brightness over its
own broad mean (128: the mean), so one bark serves trees of any colour, on the right its height.
"""

import os
import sys

import numpy as np
from PIL import Image

NAMES = ["bark_willow_02", "pine_bark", "sakura_bark"]  # furrowed, scaly, smooth: the order of BARK in habits.ts
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../viewer/src/map/ground/grown/bark.webp")


def broad(a, r=0.06):
    """a blurred over a share r of its width, wrapping round as the scans tile."""
    f = np.fft.fftfreq(a.shape[0])[:, None] ** 2 + np.fft.fftfreq(a.shape[1])[None] ** 2
    return np.fft.ifft2(np.fft.fft2(a) * np.exp(-2 * (np.pi * r * a.shape[0]) ** 2 * f)).real


def cell(folder, name):
    grey = lambda kind: np.asarray(Image.open(f"{folder}/{name}_{kind}_1k.jpg").convert("L").resize((512, 512), Image.LANCZOS), float)
    tone, h = grey("diff"), grey("disp")
    tone = 128 * tone / broad(tone)
    h = h - broad(h)
    return np.hstack([tone, 128 + h * 40 / h.std()])


img = np.vstack([cell(sys.argv[1], n) for n in NAMES])
Image.fromarray(np.clip(img, 0, 255).astype(np.uint8)).save(OUT, quality=72, method=6)
print(OUT, os.path.getsize(OUT))
