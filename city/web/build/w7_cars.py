"""Car search, step 2: parked cars stand parallel, so learn the heading of each row from its neighbours, then keep the best boxes that do not overlap.
Writes web/data/cars.bin: x, y, z, heading, ground slope x and y, r, g, b per car."""
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as ndi
from w6_cars import CACHE, DATA, HALF, LEN, PX, TH, WID, campus, n

f = np.load(CACHE / "cars_score.npz"); r, c, e = f["r"], f["c"], np.maximum(f["e"].astype("f4"), 0); im = campus(); img = np.asarray(im)
G = 10; V = np.zeros((n // G, n // G, 24), "f4")
np.maximum.at(V, (r // G, c // G), e ** 6)
V = ndi.gaussian_filter(V, (2.6, 2.6, .7), mode=("constant", "constant", "wrap")); dom = V.argmax(2)[r // G, c // G]
near = np.stack([e[np.arange(len(r)), (dom + k) % 24] for k in (-1, 0, 1)], 1); j = near.argmax(1); s, t = near[np.arange(len(r)), j], TH[(dom + j - 1) % 24]
other = e.max(1); k = other > np.maximum(1.0, s * 1.5); s[k] = other[k] * .8; t[k] = TH[e.argmax(1)[k]]  # a clear car that stands across
S = np.zeros((n, n), "f4"); S[r, c] = s; k = (S[r, c] == ndi.maximum_filter(S, 5)[r, c]) & (s > .5); r, c, s, t = r[k], c[k], s[k], t[k]
gray = img.mean(2) / 255; a, b = np.meshgrid(np.linspace(-1.9, 1.9, 14), np.linspace(-.6, .6, 5)); C, D = np.cos(t)[:, None], np.sin(t)[:, None]
q = ndi.map_coordinates(gray, [r[:, None] - (a.ravel() * D + b.ravel() * C) / PX, c[:, None] + (a.ravel() * C - b.ravel() * D) / PX], order=1, mode="nearest")
s = s * np.clip(q.std(1) / .085, .45, 1.1); k = s > .62; r, c, s, t = r[k], c[k], s[k], t[k]; o = np.argsort(-s); r, c, t = r[o], c[o], t[o]
used = np.zeros((n, n), bool); out = []; yy, xx = np.mgrid[-14:15, -14:15]
for y, x, h in zip(r, c, t):
    if not (15 < y < n - 15 and 15 < x < n - 15):
        continue
    u, v = (xx * np.cos(h) - yy * np.sin(h)) * PX, (xx * np.sin(h) + yy * np.cos(h)) * PX; box = (abs(u) < LEN / 2) & (abs(v) < WID / 2); w = used[y - 14:y + 15, x - 14:x + 15]
    if (w & box).sum() <= .08 * box.sum():
        w |= box; px = img[y - 14:y + 15, x - 14:x + 15][(abs(u) < 2) & (abs(v) < .7)]; out.append([-HALF + (x + .5) * PX, HALF - (y + .5) * PX, h, *np.percentile(px, 65, axis=0)])
out = np.array(out, "f4"); T = np.load(CACHE / "terr_inner.npy"); at = lambda dx, dy: ndi.map_coordinates(T, [(2000 - out[:, 1] - dy) / 4 - .5, (out[:, 0] + dx + 2000) / 4 - .5], order=1)
np.column_stack([out[:, :2], at(0, 0), out[:, 2], (at(1.5, 0) - at(-1.5, 0)) / 3, (at(0, 1.5) - at(0, -1.5)) / 3, out[:, 3:]]).astype("f4").tofile(DATA / "cars.bin"); print("cars", len(out))
d = ImageDraw.Draw(im)
for x, y, h, *_ in out:
    u, v = np.array([np.cos(h), np.sin(h)]) * LEN / 2, np.array([-np.sin(h), np.cos(h)]) * WID / 2; d.polygon([((p[0] + HALF) / PX, (HALF - p[1]) / PX) for p in (np.array([x, y]) + i * u + j * v for i, j in ((1, 1), (1, -1), (-1, -1), (-1, 1)))], outline=(255, 0, 0))
im.save(CACHE / "cars_check.png")
