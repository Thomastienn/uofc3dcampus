"""Stage 8: check map before Blender. Footprints over the photo must line up; heights must vary."""
import pickle
import numpy as np
import matplotlib; matplotlib.use("Agg")
import matplotlib.pyplot as plt
from PIL import Image
from config import CACHE, INNER_R, OUT
Image.MAX_IMAGE_PIXELS = None
b = np.load(CACHE / "buildings.npy"); t = np.load(CACHE / "trees.npy")
osm = pickle.load(open(CACHE / "osm.pkl", "rb"))
f, ax = plt.subplots(1, 2, figsize=(22, 11))
s = ax[0].scatter(b[:, 0], b[:, 1], c=np.clip(b[:, 2], 2, 60), s=np.clip(b[:, 3] / 120, .3, 30), cmap="turbo", lw=0)
ax[0].add_patch(plt.Circle((0, 0), INNER_R, fill=False, color="k")); ax[0].plot(0, 0, "k*", ms=12); ax[0].set_aspect("equal"); plt.colorbar(s, ax=ax[0], label="roof height m")
for _, tg, g in osm["areas"]:
    if tg.get("natural") == "water":
        for p in getattr(g, "geoms", [g]): ax[0].fill(*p.exterior.xy, color="#4a90c0", lw=0)
for i in range(2):
    for j in range(2):
        ax[1].imshow(np.asarray(Image.open(CACHE / f"img_core_{i}{j}.jpg").resize((2000, 2000))), extent=(-800 + 800 * i, 800 * i, -800 * j, 800 - 800 * j))
for _, tg, g in osm["areas"]:
    if "building" in tg and g.centroid.distance(__import__("shapely").Point(0, 0)) < 700:
        for p in getattr(g, "geoms", [g]): ax[1].plot(*p.exterior.xy, "r", lw=.8)
m = t[:, 3] < 40; ax[1].scatter(t[m, 0], t[m, 1], s=1, c=np.where(t[m, 4] > 0, "cyan", "yellow"))
ax[1].set_xlim(-330, 430); ax[1].set_ylim(-330, 430); plt.tight_layout(); plt.savefig(OUT / "check_map.png", dpi=75)
