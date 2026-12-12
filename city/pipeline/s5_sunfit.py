"""Stage 5a: fit the photo's sun (from shadows) and its building lean (from roof edges) against lidar."""
import json
import numpy as np
from PIL import Image
from scipy.ndimage import map_coordinates, sobel, gaussian_filter
from config import CACHE, TIERS
Image.MAX_IMAGE_PIXELS = None

dsm = np.load(CACHE / "dsm_inner.npy"); dtm = np.load(CACHE / "dtm_inner.npy")


def mosaic(name, px):
    half, res, z, k = TIERS[name]
    n = int(2 * half / k / px)
    rows = [np.hstack([np.asarray(Image.open(CACHE / f"img_{name}_{i}{j}.jpg").convert("L").resize((n, n), Image.BOX), "f4") for i in range(k)]) for j in range(k)]
    return np.vstack(rows)


def shadow(S, az, el, reach=260):
    a = np.radians(az); dx, dy = np.sin(a), np.cos(a); t = np.tan(np.radians(el))
    out = np.zeros(S.shape, bool); yy, xx = np.mgrid[0:S.shape[0], 0:S.shape[1]]
    for d in range(2, reach, 2):
        c = np.clip((xx + dx * d).astype(int), 0, S.shape[1] - 1); r = np.clip((yy - dy * d).astype(int), 0, S.shape[0] - 1)
        out |= S[r, c] > S + d * t + 1.0
    return out


res = {}
for tier in ("core", "sharp"):
    half = int(TIERS[tier][0]); c = 2000
    S = dsm[c - half:c + half, c - half:c + half]; G = dtm[c - half:c + half, c - half:c + half]
    I = mosaic(tier, 1.0); n = S - G
    h = min(half, 800); w = slice(half - h, half + h)
    s2, i2, g2 = S[w, w][::2, ::2], I[w, w][::2, ::2], (n[w, w] < 1)[::2, ::2]
    sub = np.zeros_like(g2); sub[:] = g2

    def score(az, el):
        # 2 m grid: march in cells of 2 m
        m = shadow_cells(s2, az, el)
        return np.corrcoef(m[sub], -i2[sub])[0, 1]

    def shadow_cells(S, az, el):
        a = np.radians(az); dx, dy = np.sin(a), np.cos(a); t = np.tan(np.radians(el))
        out = np.zeros(S.shape, "f4"); yy, xx = np.mgrid[0:S.shape[0], 0:S.shape[1]]
        for d in range(1, 90):
            cc = np.clip(np.rint(xx + dx * d).astype(int), 0, S.shape[1] - 1); r = np.clip(np.rint(yy - dy * d).astype(int), 0, S.shape[0] - 1)
            np.maximum(out, S[r, cc] > S + 2 * d * t + 1.0, out=out)
        return out
    grid = [(score(az, el), az, el) for az in range(90, 271, 10) for el in (20, 30, 40, 50, 60)]
    b = max(grid)
    for st_a, st_e in ((4, 4), (1.5, 1.5)):
        b = max((score(b[1] + i * st_a, b[2] + j * st_e), b[1] + i * st_a, b[2] + j * st_e) for i in (-2, -1, 0, 1, 2) for j in (-2, -1, 0, 1, 2) if b[2] + j * st_e > 8)
    # lean: roof points (top side of tall edges) land at xy + k * height in the photo
    E = np.hypot(sobel(gaussian_filter(I, .7), 0), sobel(gaussian_filter(I, .7), 1))
    from scipy.ndimage import minimum_filter
    m = (n > 8) & (n - minimum_filter(n, 3) > 6)
    r, cc = np.nonzero(m); hh = n[r, cc]
    ls = max((float(map_coordinates(E, [r - ky * hh, cc + kx * hh], order=1, mode="nearest").mean()), kx, ky)
             for kx in np.arange(-.4, .41, .02) for ky in np.arange(-.4, .41, .02))
    base = float(map_coordinates(E, [r, cc], order=1).mean())
    res[tier] = dict(sun_az=b[1], sun_el=b[2], corr=float(b[0]), lean=[float(ls[1]), float(ls[2])], lean_gain=ls[0] / base)
    print(tier, res[tier], flush=True)
json.dump(res, open(CACHE / "sunfit.json", "w"), indent=1)
