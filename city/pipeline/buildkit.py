"""What every building of stage 6 uses: lidar heights, the mesh buffers they all write to, walls, flat roofs and colours."""
import json
import math
from collections import Counter
import numpy as np
from scipy import ndimage as ndi
from config import CACHE, FULL_HALF
from meshkit import Buf, tri

dtm1, dsm1 = np.load(CACHE / "dtm_inner.npy"), np.load(CACHE / "dsm_inner.npy")
dtm4, dsm4 = np.load(CACHE / "dtm_full.npy"), np.load(CACHE / "dsm_full.npy")
Z0 = float(dtm1[2000, 2000])
LEAN = json.load(open(CACHE / "sunfit.json"))["core"]["lean"]


def samp(a, x, y, order=1):
    half, st = (2000, 1.0) if a.shape[0] == 4000 else (FULL_HALF + 300, 4.0)
    return ndi.map_coordinates(a, [(half - np.asarray(y)) / st - .5, (np.asarray(x) + half) / st - .5], order=order, mode="nearest")


def ground(x, y):
    i = np.maximum(np.abs(x), np.abs(y)) < 1990
    return np.where(i, samp(dtm1, x, y), samp(dtm4, x, y)) - Z0


B = {k: Buf() for k in ("glass", "concrete", "brick", "metal", "stucco", "roof", "gravel", "houseroof", "outwall", "outroof")}
BX = {k: [] for k in ("concrete", "brick", "metal", "stucco", "frame")}
stat = Counter()


def roof_uv(v):  # metres, shifted by the photo lean so a roof picks up its own pixels
    return v[:, :2] + np.outer(v[:, 2] - v[:, 3], LEAN)


def flat_top(poly, z, zg, col, buf="roof"):
    v, t = tri(poly)
    if len(t):
        p = np.column_stack([v, np.full(len(v), z)])[t]
        uv = (v + np.array(LEAN) * (z - zg))[t]
        B[buf].bulk(p, uv, 3, np.tile(col, (len(t), 1)))


def wall(buf, a, b, z0a, z0b, z1a, z1b, col, su=1., sv=1., zr=0.):
    L = math.hypot(b[0] - a[0], b[1] - a[1])
    B[buf].add([(*a, z0a), (*b, z0b), (*b, z1b), (*a, z1a)], [(0, (z0a - zr) / sv), (L / su, (z0b - zr) / sv), (L / su, (z1b - zr) / sv), (0, (z1a - zr) / sv)], col)


def lin(c):
    return [x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in c]


def jit(c, rng, k=.03):
    d = rng.uniform(-k, k)
    return [min(1, max(0, x + d)) for x in c]


def frame_of(poly):
    """Min-rect centre, long axis angle, half length, half width."""
    r = np.asarray(poly.minimum_rotated_rectangle.exterior.coords)
    e = r[1] - r[0], r[2] - r[1]
    u = e[0] if np.hypot(*e[0]) >= np.hypot(*e[1]) else e[1]
    c = r[:4].mean(0)
    l = sorted((np.hypot(*e[0]), np.hypot(*e[1])))
    return c, math.atan2(u[1], u[0]), l[1] / 2, l[0] / 2
