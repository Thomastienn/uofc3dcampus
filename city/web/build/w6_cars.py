"""Car search, step 1: in parking and road areas of the campus photo, score a car-sized box at every place and heading by how well edges sit on its outline.
w7_cars.py picks the cars. Also writes the terrain grid the ground mesh was made from."""
import pickle
import sys
from pathlib import Path
import numpy as np
from PIL import Image
from rasterio.features import rasterize
from rasterio.transform import from_origin
from scipy import ndimage as ndi
from scipy.signal import fftconvolve
sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "pipeline"))
from config import CACHE, ROOT
Image.MAX_IMAGE_PIXELS = None
DATA = ROOT / "web" / "data"; HALF, PX, LEN, WID = 800., .2, 4.6, 1.85
n = int(2 * HALF / PX); osm = pickle.load(open(CACHE / "osm.pkl", "rb")); A = [x[-2:] for x in osm["areas"]]; L = [x[-2:] for x in osm["lines"]]
W = dict(motorway=13, trunk=13, primary=12, secondary=11, tertiary=9, residential=9, unclassified=8, service=6, primary_link=6, secondary_link=6, trunk_link=6)

TH = np.arange(24) * np.pi / 24


def kernels(th):
    """Four thin bars on the outline of a box with heading th, each with the outward normal, and the inside."""
    r = 16; y, x = np.mgrid[r:-r - 1:-1, -r:r + 1] * PX; c, s = np.cos(th), np.sin(th); u, v = x * c + y * s, -x * s + y * c; out = []
    for d, e, lim, nor in ((v, u, LEN * .40, (-s, c)), (u, v, WID * .36, (c, s))):
        half = WID / 2 if nor == (-s, c) else LEN / 2
        for g in (1, -1):
            k = np.exp(-.5 * ((d - g * half) / .16) ** 2) * (abs(e) < lim); out.append((k / k.sum(), nor))
    ins = ((abs(u) < LEN * .42) & (abs(v) < WID * .38)).astype("f4"); return out, ins / ins.sum()


def campus():
    im = Image.new("RGB", (16000, 16000))
    for j in range(2):
        for i in range(2):
            q = Image.open(CACHE / f"img_core_{i}{j}.jpg").convert("RGB"); im.paste(q if q.size == (8000, 8000) else q.resize((8000, 8000)), (i * 8000, j * 8000))
    return im.resize((n, n), Image.BOX)


def detect(img, ok):
    g = img.astype("f4").mean(2) / 255; g = ndi.gaussian_filter(g, .6); gy, gx = np.gradient(g); gy = -gy  # y up
    sat = (img.max(2).astype("f4") - img.min(2)) / 255; m = fftconvolve
    out = []
    road = ndi.median_filter(g[::4, ::4], 31); road = ndi.zoom(road, 4, order=1)[:g.shape[0], :g.shape[1]]; dif = abs(g - road) + .7 * sat
    for th in TH:
        K, ins = kernels(th); e = [m(abs(gx * nx + gy * ny), k[::-1, ::-1], "same") for k, (nx, ny) in K]
        long_ = np.minimum(e[0], e[1]); short = np.minimum(e[2], e[3]); body = m(dif, ins[::-1, ::-1], "same")
        s = np.sqrt(np.maximum(long_, 0) * np.maximum(long_ + short, 0)) * 6 + body * .9; s = np.where(ok & (long_ > .018) & (body > .07), s, -1); out.append(s[ok].astype("f2"))
    return np.stack(out, 1)


if __name__ == "__main__":
    np.dstack([np.load(CACHE / "terr_inner.npy"), np.zeros((1000, 1000))]).astype("<f2").tofile(DATA / "terr_inner.rg16f")
    img = np.asarray(campus())
    tr = from_origin(-HALF, HALF, PX, PX)
    sh = [(g, 1) for t, g in A if t.get("amenity") == "parking" and t.get("parking", "surface") == "surface" and not g.is_empty] + [(g.buffer(W[t["highway"]] / 2), 1) for t, g in L if t.get("highway") in W and t.get("tunnel") != "yes"]
    ok = rasterize(sh, (n, n), transform=tr, dtype="u1") > 0
    tall = np.fromfile(DATA / "height_inner.rg16f", "<f2").reshape(4000, 4000, 2)[1200:2800, 1200:2800, 1]; ok &= ndi.zoom(ndi.uniform_filter(tall.astype("f4"), 3), 5, order=0) < 2.2  # no tree crowns
    q = ndi.uniform_filter(img.astype("f4"), (7, 7, 1)); ok &= q[..., 1] < np.maximum(q[..., 0], q[..., 2]) + 7  # no shrubs
    bl = [(g, 1) for t, g in A if t.get("building") and not g.is_empty]; ok &= rasterize(bl, (n, n), transform=tr, dtype="u1") == 0
    R, C, E = [], [], []  # places and their score for each of the 24 headings
    for y in range(0, n, 1000):
        for x in range(0, n, 1000):
            y0, x0 = max(0, y - 40), max(0, x - 40); o = ok[y0:y + 1040, x0:x + 1040]
            if o.any():
                e = detect(img[y0:y + 1040, x0:x + 1040], o); r, c = np.nonzero(o); r += y0; c += x0; k = (r >= y) & (r < y + 1000) & (c >= x) & (c < x + 1000) & (e.max(1) > .42); R.append(r[k]); C.append(c[k]); E.append(e[k])
    np.savez(CACHE / "cars_score.npz", r=np.concatenate(R), c=np.concatenate(C), e=np.concatenate(E))
