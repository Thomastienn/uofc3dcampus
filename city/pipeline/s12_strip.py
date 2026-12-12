"""Stage 12: draw the raw map lines from the hero camera, then join the five stages into one strip."""
import pickle
import sys
import numpy as np
from PIL import Image, ImageDraw
from config import CACHE, CAMERAS, OUT
cam = sys.argv[1] if len(sys.argv) > 1 else "hero"
W, H, S = 1280, 720, 2
osm = pickle.load(open(CACHE / "osm.pkl", "rb")); T = np.load(CACHE / "terr_full.npy")
p, q, f = CAMERAS[cam]; p = np.array(p, float); d = np.array(q) - p; d /= np.linalg.norm(d)
r = np.cross(d, [0, 0, 1]); r /= np.linalg.norm(r); u = np.cross(r, d)
im = Image.new("RGB", (W * S, H * S), (14, 20, 30)); dr = ImageDraw.Draw(im)


def line(xy, col, w):
    a = np.asarray(xy)[:, :2]; n = np.maximum(np.hypot(*np.diff(a, axis=0).T) // 40, 0).astype(int) + 1
    a = np.concatenate([np.linspace(s, e, k, endpoint=False) for s, e, k in zip(a[:-1], a[1:], n)] + [a[-1:]])
    i = np.clip(((7000 - a[:, 1]) / 16).astype(int), 0, 874); j = np.clip(((a[:, 0] + 7000) / 16).astype(int), 0, 874)
    v = np.column_stack([a, T[i, j]]) - p; z = v @ d; ok = z > 20; z = np.where(ok, z, 1)
    X = W * S * (.5 + v @ r / z * f / 36); Y = S * (H / 2 - v @ u / z * f / 36 * W)
    for k in np.flatnonzero(ok[:-1] & ok[1:]):
        dr.line((X[k], Y[k], X[k + 1], Y[k + 1]), fill=col, width=w)


for _, t, g in osm["areas"]:
    col = (86, 132, 168) if "building" in t else (46, 92, 140) if t.get("natural") == "water" else (44, 84, 62) if t.get("leisure") in ("park", "pitch") else None
    if col:
        for s in getattr(g, "geoms", [g]):
            line(s.exterior.coords, col, 1)
for _, t, g in osm["lines"]:
    if "highway" in t:
        for s in getattr(g, "geoms", [g]):
            line(s.coords, (232, 186, 112) if t["highway"] in ("motorway", "trunk", "primary", "secondary") else (122, 112, 98), 2 if t["highway"] in ("motorway", "trunk", "primary") else 1)
im.resize((W, H), Image.LANCZOS).save(OUT / f"{cam}_lines.png")
st = [Image.open(OUT / f"{cam}_{s}.png").convert("RGB") for s in ("lines", "grey", "flat", "map", "final")]
st = [i.resize((W, H), Image.LANCZOS) for i in st]
strip = Image.new("RGB", (W * 5 + 32, H), "white")
for k, i in enumerate(st):
    strip.paste(i, (k * (W + 8), 0))
strip.save(OUT / f"{cam}_strip.png")
one = Image.new("RGB", (W, H))  # one frame cut into five slices of the same view
for k, i in enumerate(st):
    a, b = W * k // 5, W * (k + 1) // 5; one.paste(i.crop((a, 0, b, H)), (a, 0)); ImageDraw.Draw(one).line((a, 0, a, H), fill="white", width=2)
one.save(OUT / f"{cam}_stages.png"); print("ok")
