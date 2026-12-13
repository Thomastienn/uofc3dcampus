"""Baked light volumes. Rays march the lidar height field: buildings are solid, tree crowns let part of the light through.

Two RGBA8 volumes per zone, heights measured above ground on a log scale:
  sky : sky light arriving, as order-1 spherical harmonics (mean, x, y, z)
  gi  : light bounced off ground, walls and leaves (rgb) + how much direct sun gets there
"""
import json
import math
import sys
from pathlib import Path
import numba as nb
import numpy as np
from PIL import Image
from scipy import ndimage as ndi
sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "pipeline"))
from config import CACHE, FULL_HALF, ROOT, TIERS
Image.MAX_IMAGE_PIXELS = None
DATA = ROOT / "web" / "data"
SUN = json.load(open(CACHE / "sunfit.json"))["core"]; az, el = math.radians(SUN["sun_az"]), math.radians(SUN["sun_el"])
S = np.array([math.sin(az) * math.cos(el), math.cos(az) * math.cos(el), math.sin(el)])
SUN_E = np.array([1., .90, .76]) * 4.6
Z0 = json.load(open(CACHE / "z0.json"))["z0"]
SA, SB, SC = 1.6, .33, .6  # level k sits SC + SA*(exp(SB*k)-1) metres above ground
ZMAX = 70.


@nb.njit(fastmath=True, inline="always")
def cell(x, y, half, st, n):
    i = int((x + half) / st); j = int((half - y) / st)
    return min(max(j, 0), n - 1), min(max(i, 0), n - 1)


@nb.njit(fastmath=True, inline="always")
def march(x, y, z, dx, dy, dz, G, H, C, half, st, n, t0, reach):
    """Returns (hit kind 0 sky 1 ground 2 wall 3 roof, distance, transmittance, leaf light share)."""
    t = t0; T = 1.; prev = 0.
    while t < reach:
        px, py, pz = x + dx * t, y + dy * t, z + dz * t
        j, i = cell(px, py, half, st, n); g = G[j, i]
        if pz - g > ZMAX and dz >= 0:
            return 0, t, T
        if pz < g + H[j, i]:
            if H[j, i] < 1.:
                return 1, t, T
            return (3 if pz > g + H[j, i] - 1.5 * max(st, -dz * (t - prev)) else 2), t, T
        c = C[j, i]; h = pz - g
        if c > 2.5 and c * .28 < h < c:
            T *= math.exp(-.20 * (t - prev))
            if T < .03:
                return 4, t, 0.
        prev = t; t += max(st * .8, t * .10)
    return 0, t, T


@nb.njit(parallel=True, fastmath=True)
def sunvis(nx, nl, half, vst, off, G, H, C, st, n, S):
    out = np.zeros((nl, nx, nx), "f4")
    for j in nb.prange(nx):
        for i in range(nx):
            x, y = -off + (i + .5) * vst, off - (j + .5) * vst; a, b = cell(x, y, half, st, n)
            for k in range(nl):
                z = G[a, b] + SC + SA * (math.exp(SB * k) - 1)
                if z < G[a, b] + H[a, b]:
                    out[k, j, i] = -1.  # inside a building
                    continue
                kind, _, T = march(x, y, z, S[0], S[1], S[2], G, H, C, half, st, n, st * .6, 260.)
                out[k, j, i] = T if kind == 0 else 0.
    return out


@nb.njit(parallel=True, fastmath=True)
def trace(sv, gi, sky, nx, nl, half, vst, off, G, H, C, A, W, st, n, S, SUN_E, SKY_E, rays, D, L, reach):
    for j in nb.prange(nx):
        for i in range(nx):
            x, y = -off + (i + .5) * vst, off - (j + .5) * vst; a, b = cell(x, y, half, st, n)
            ph = ((i * 73856093) ^ (j * 19349663)) % 1024 / 1024. * 6.2832; cp, sp = math.cos(ph), math.sin(ph)
            for k in range(nl):
                if sv[k, j, i] < 0:
                    continue
                z = G[a, b] + SC + SA * (math.exp(SB * k) - 1)
                s0 = s1 = s2 = s3 = r0 = r1 = r2 = 0.
                for q in range(rays):
                    dx, dy, dz = D[q, 0] * cp - D[q, 1] * sp, D[q, 0] * sp + D[q, 1] * cp, D[q, 2]
                    kind, t, T = march(x, y, z, dx, dy, dz, G, H, C, half, st, n, st * .5, reach)
                    if kind == 0:
                        if dz > 0:
                            w = L[q] * T; s0 += w; s1 += w * dx; s2 += w * dy; s3 += w * dz
                        elif T > 0:  # past the reach, below the horizon: far ground
                            r0 += T * .05 * SKY_E[0]; r1 += T * .05 * SKY_E[1]; r2 += T * .05 * SKY_E[2]
                    elif kind < 4:
                        tb = max(t - st, 0.); px, py, pz = x + dx * tb, y + dy * tb, z + dz * tb
                        u, v = cell(px, py, off, vst, nx); gj, gi_ = cell(px, py, half, st, n)
                        kk = min(max(int(math.log(max((pz - G[gj, gi_] - SC) / SA + 1., 1.)) / SB + .5), 0), nl - 1)
                        vis = max(sv[kk, u, v], 0.)
                        if kind == 2:
                            l = math.sqrt(dx * dx + dy * dy) + 1e-6; ndl = max(0., -(dx * S[0] + dy * S[1]) / l); amb = .5
                            hj, hi = cell(x + dx * t, y + dy * t, half, st, n); al = W[hj, hi]
                        else:
                            ndl = S[2]; amb = .85; hj, hi = cell(x + dx * t, y + dy * t, half, st, n); al = A[hj, hi]
                        for c in range(3):
                            e = al[c] / math.pi * (SUN_E[c] * vis * ndl + SKY_E[c] * amb * .75 + math.pi * gi[kk, u, v, c]) * T
                            if c == 0: r0 += e
                            elif c == 1: r1 += e
                            else: r2 += e
                    if T < .97:  # light scattered by the crown itself
                        f = (1 - T) * .30
                        vis = .45
                        r0 += f * .11 * (SUN_E[0] * vis + SKY_E[0]) / math.pi * 2; r1 += f * .17 * (SUN_E[1] * vis + SKY_E[1]) / math.pi * 2; r2 += f * .04 * (SUN_E[2] * vis + SKY_E[2]) / math.pi * 2
                sky[k, j, i, 0] = s0 / rays; sky[k, j, i, 1] = s1 / rays; sky[k, j, i, 2] = s2 / rays; sky[k, j, i, 3] = s3 / rays
                gi[k, j, i, 0] = r0 / rays; gi[k, j, i, 1] = r1 / rays; gi[k, j, i, 2] = r2 / rays


def fib(n):
    i = np.arange(n) + .5; z = 1 - 2 * i / n; a = math.pi * (1 + 5 ** .5) * i; r = np.sqrt(1 - z * z)
    return np.column_stack([r * np.cos(a), r * np.sin(a), z])


def photo(tier, n):
    k = TIERS[tier][3]; c = [round(n * i / k) for i in range(k + 1)]; out = np.zeros((n, n, 3), "f4")
    for j in range(k):
        for i in range(k):
            im = Image.open(CACHE / f"img_{tier}_{i}{j}.jpg"); im.draft("RGB", (im.width // 4, im.height // 4))
            out[c[j]:c[j + 1], c[i]:c[i + 1]] = np.asarray(im.convert("RGB").resize((c[i + 1] - c[i], c[j + 1] - c[j]), Image.BOX)) / 255.
    return np.clip((out ** 2.2) ** .84 * .64, 0, .8)


def wall_colour(names, half, st, n):
    acc = np.zeros((n * n, 3)); cnt = np.zeros(n * n)
    for nm in names:
        d = np.load(CACHE / "mesh" / f"b_{nm}.npz"); s = np.concatenate([[0], np.cumsum(d["n"])[:-1]]); p = d["v"][s]
        ij = np.clip(((half - p[:, 1]) / st).astype(int), 0, n - 1) * n + np.clip(((p[:, 0] + half) / st).astype(int), 0, n - 1)
        for c in range(3):
            acc[:, c] += np.bincount(ij, d["c"][:, c], n * n)
        cnt += np.bincount(ij, minlength=n * n)
    i = ndi.distance_transform_edt((cnt == 0).reshape(n, n), return_distances=False, return_indices=True)
    return (acc / np.maximum(cnt, 1)[:, None]).reshape(n, n, 3)[tuple(i)].astype("f4")


def zone(name, dsm, dtm, half, st, vst, nl, tier, walls, rays, sky_rgb, lum_of):
    import pickle
    import shapely
    from rasterio.features import rasterize
    from rasterio.transform import from_origin
    n = dsm.shape[0]; G = ndi.gaussian_filter(dtm, 1.2 / st).astype("f4") - np.float32(Z0)
    osm = pickle.load(open(CACHE / "osm.pkl", "rb")); B = [shapely.make_valid(g) for _, t, g in osm["areas"] if "building" in t and t.get("location") != "underground"]; del osm
    b = rasterize([g for g in B if not g.is_empty], (n, n), transform=from_origin(-half, half, st, st), dtype="u1") > 0; del B
    h = np.maximum(dsm - dtm, 0).astype("f4"); H = np.where(b, np.maximum(h, 2.4), 0).astype("f4"); C = np.where(b, 0, np.clip(ndi.maximum_filter(h, 3) if st < 2 else h, 0, 34)).astype("f4")
    m = int(round(2 * TIERS[tier][0] / st)); A = np.full((n, n, 3), .12, "f4"); o = (n - m) // 2; A[o:o + m, o:o + m] = photo(tier, m)
    W = wall_colour(walls, half, st, n)
    nx = int(2 * TIERS[tier][0] / vst); off = nx * vst / 2; D = fib(rays); L = lum_of(D)
    E = np.zeros((3,)) + sky_rgb * math.pi  # irradiance of an open horizontal surface
    sv = sunvis(nx, nl, half, vst, off, G, H, C, st, n, S); print(name, "volume", nl, nx, "inside", round(float((sv < 0).mean()), 3), flush=True)
    gi = np.zeros((nl, nx, nx, 3), "f4"); sky = np.zeros((nl, nx, nx, 4), "f4")
    for _ in range(2):
        trace(sv, gi, sky, nx, nl, half, vst, off, G, H, C, A, W, st, n, S, SUN_E, E, rays, D, L, 260. if st < 2 else 500.)
    for k in range(nl):  # fill cells inside buildings from outside, then take the sampling noise off
        bad = sv[k] < 0
        ix = tuple(ndi.distance_transform_edt(bad, return_distances=False, return_indices=True)); sky[k], gi[k] = sky[k][ix], gi[k][ix]; sv[k] = sv[k][ix]
        sky[k] = ndi.gaussian_filter(sky[k], (.6, .6, 0)); gi[k] = ndi.gaussian_filter(gi[k], (.7, .7, 0))
    gs = float(np.percentile(gi, 99.9)); q = np.empty((nl, nx, nx, 4), "u1")
    q[..., 0] = np.clip(sky[..., 0] * 1.2, 0, 1) * 255; q[..., 1:] = np.clip(sky[..., 1:] * 1.6 + .5, 0, 1) * 255; q.tofile(DATA / f"sky_{name}.rgba")
    q[..., :3] = np.sqrt(np.clip(gi / gs, 0, 1)) * 255; q[..., 3] = np.clip(sv, 0, 1) * 255; q.tofile(DATA / f"gi_{name}.rgba")
    # ground height + solid height for the window and water reflections, and building-wall colour
    s = max(1, int(round(1 / st))); hg = np.stack([G, np.maximum(H, C * .85)], -1).astype("<f2"); hg.tofile(DATA / f"height_{name}.rg16f")
    k = max(1, 1000 // 250 if st < 2 else 1); w = W[::k, ::k]; np.dstack([np.sqrt(np.clip(w, 0, 1)) * 255, (C[::k, ::k] > 2.5) * 255]).astype("u1").tofile(DATA / f"wall_{name}.rgba")
    print(name, "open sky", sky[-1, ..., 0].mean(), "gi", gi.mean((0, 1, 2)), "scale", gs, flush=True)
    return dict(n=nx, nl=nl, off=off, half=half, hn=n, wn=w.shape[0], gi=gs)


if __name__ == "__main__":
    nb.set_num_threads(12)
    lit = np.load(DATA / "lit_sky.npy")  # 256x128 radiance seen by surfaces, from the Blender world
    lum = lit.mean(2); z = np.cos((np.arange(lit.shape[0]) + .5) / lit.shape[0] * np.pi); up = z > 0; w = np.sin((np.arange(lit.shape[0]) + .5) / lit.shape[0] * np.pi)[:, None]
    rgb = (lit[up] * (w * np.maximum(z, 0)[:, None])[up][..., None]).sum((0, 1)) / (w * np.maximum(z, 0)[:, None])[up].sum() / lit.shape[1]; scale = rgb.mean()

    def lum_of(D):  # sky brightness toward a direction, 1 = cosine-weighted mean
        r = lum.mean(1); return np.interp(np.arccos(np.clip(D[:, 2], -1, 1)) / np.pi * len(r) - .5, np.arange(len(r)), r) / scale
    out = dict(sky=rgb.tolist(), a=SA, b=SB, c=SC, sun=S.tolist(), sunE=SUN_E.tolist()); print("sky mean radiance", rgb)
    ld = lambda f: np.load(CACHE / f"{f}.npy")
    out["inner"] = zone("inner", ld("dsm_inner"), ld("dtm_inner"), 2000., 1., 3., 12, "sharp", ("concrete", "brick", "stucco"), 96, rgb, lum_of)
    out["outer"] = zone("outer", ld("dsm_full"), ld("dtm_full"), 7000., 4., 12., 8, "mid", ("outwall", "stucco", "concrete"), 64, rgb, lum_of)
    json.dump(out, open(DATA / "light.json", "w"))
