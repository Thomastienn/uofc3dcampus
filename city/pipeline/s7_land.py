"""Stage 7: terrain grids, trees from lidar canopy, water mask, flat-colour map, lamps."""
import json
import pickle
import numpy as np
import shapely
from PIL import Image
from rasterio.features import rasterize
from rasterio.transform import from_origin
from scipy import ndimage as ndi
from config import CACHE, FAR_HALF, FAR_SHIFT_X, FULL_HALF, SEED, TIERS
Image.MAX_IMAGE_PIXELS = None
Z0 = json.load(open(CACHE / "z0.json"))["z0"]
dtm1, dsm1, dtm4, dsm4 = (np.load(CACHE / f"{n}.npy") for n in ("dtm_inner", "dsm_inner", "dtm_full", "dsm_full"))
osm = pickle.load(open(CACHE / "osm.pkl", "rb"))
A = [(t, shapely.make_valid(g)) for _, t, g in osm["areas"]]
bld = [g for t, g in A if "building" in t]
water = [g for t, g in A if t.get("natural") == "water" or t.get("waterway") == "riverbank"]
rng = np.random.default_rng(SEED)


def ras(geoms, half, res, buf=0.0):
    n = int(2 * half / res)
    g = [x.buffer(buf) if buf else x for x in geoms]
    g = [x for x in g if not x.is_empty]
    return rasterize(g, (n, n), transform=from_origin(-half, half, res, res), dtype="u1") if g else np.zeros((n, n), "u1")


def rgb(name, px):
    half, _, _, k = TIERS[name]
    n = int(2 * half / px)
    c = [round(n * i / k) for i in range(k + 1)]  # k may not divide n
    out = np.zeros((n, n, 3), "f4")
    for j in range(k):
        for i in range(k):
            im = Image.open(CACHE / f"img_{name}_{i}{j}.jpg").resize((c[i + 1] - c[i], c[j + 1] - c[j]), Image.BOX)
            out[c[j]:c[j + 1], c[i]:c[i + 1]] = np.asarray(im)
    return out


# terrain: (z grid, step, origin) with the lidar ground lightly smoothed
inner = ndi.gaussian_filter(dtm1, 1.2)[2::4, 2::4] - Z0
np.save(CACHE / "terr_inner.npy", inner)
np.save(CACHE / "terr_full.npy", ndi.uniform_filter(dtm4, 4)[2::4, 2::4] - Z0)
far = np.load(CACHE / "dem_far.npy")
yy, xx = np.mgrid[0:1000, 0:1000]; X = FAR_SHIFT_X - FAR_HALF + (xx + .5) * 120; Y = FAR_HALF - (yy + .5) * 120
m = np.maximum(abs(X), abs(Y)) < 6500
ref = ndi.map_coordinates(dtm4, [(FULL_HALF + 300 - Y[m]) / 4, (X[m] + FULL_HALF + 300) / 4], order=1)
off = float(np.median(ref - far[m])); d2 = X ** 2 + Y ** 2
far = far + off - Z0 - d2 / (2 * 6371000 * 1.15)  # earth curvature with refraction: 80 km away sits 430 m lower
far[np.maximum(abs(X), abs(Y)) < FULL_HALF + 400] -= 12
np.save(CACHE / "terr_far.npy", far.astype("f4")); print("far offset", round(off, 2), "peak", far.max())

# trees: local maxima of the canopy, off buildings, water and paved lidar noise
T = []


def canopy(dsm, dtm, half, st, img, win, hmin, keep):
    h = dsm - dtm
    n = h.shape[0]
    c = (n - int(2 * half / st)) // 2
    h = h[c:n - c, c:n - c]
    bad = ras(bld, half, st, 1.0 if st == 1 else 2.0) | ras(water, half, st)
    h = np.where(bad > 0, 0, h)
    g = ndi.gaussian_filter(h, .8) if st == 1 else h
    pk = (g == ndi.maximum_filter(g, win)) & (h > hmin) & (h < 32)
    if st == 1:
        pk &= ndi.uniform_filter((h > 1.8).astype("f4"), 3) > .6  # a crown, not a lamp post
    green = img[..., 1] - .5 * img[..., 0] - .5 * img[..., 2]
    green = ndi.uniform_filter(green, 3)
    pk &= green > 1.5
    r, q = np.nonzero(pk)
    if keep:
        k = np.maximum(abs(-half + (q + .5) * st), abs(half - (r + .5) * st)) > keep
        r, q = r[k], q[k]
    drop = h[r, q] - ndi.percentile_filter(h, 40, size=5 if st == 1 else 3)[r, q]
    lum = ndi.uniform_filter(img.mean(2), 3)[r, q]
    con = (drop / np.maximum(h[r, q], 1) > .45) & (h[r, q] > 5) & (lum < np.median(lum) * 1.1) if st == 1 else (lum < np.percentile(lum, 22))
    jx, jy = rng.uniform(-.3, .3, (2, len(r))) * st
    T.append(np.column_stack([-half + (q + .5) * st + jx, half - (r + .5) * st + jy, h[r, q], con, green[r, q], lum]))
    print("trees", st, len(r), "conifer", int(con.sum()))


canopy(dsm1, dtm1, 1700, 1.0, rgb("sharp", 1.0), 5, 2.8, 0)
canopy(dsm4, dtm4, FULL_HALF, 4.0, rgb("mid", 4.0), 3, 3.5, 1700)
T = np.vstack(T)
w = shapely.STRtree(water)
wet = np.unique(w.query(shapely.points(T[:, :2]), predicate="intersects")[0])  # raster edge + jitter leaves a few
T = np.delete(T, wet, 0); print("dropped from water", len(wet))
assert len(w.query(shapely.points(T[:, :2]), predicate="intersects")[0]) == 0, "tree on water"
x, y = T[:, 0], T[:, 1]
zi = ndi.map_coordinates(dtm1, [2000 - y - .5, x + 2000 - .5], order=1, mode="nearest"); zo = ndi.map_coordinates(dtm4, [(7000 - y) / 4 - .5, (x + 7000) / 4 - .5], order=1, mode="nearest")
np.save(CACHE / "trees.npy", np.column_stack([x, y, np.where(np.maximum(abs(x), abs(y)) < 1990, zi, zo) - Z0, T[:, 2:]]).astype("f4"))

lamps = np.array([g.coords[0] for _, t, g in osm["points"] if t.get("highway") == "street_lamp" and np.hypot(*g.coords[0]) < 1600]).reshape(-1, 2)
print("lamps", len(lamps))
if len(lamps):
    np.save(CACHE / "lamps.npy", np.column_stack([lamps, ndi.map_coordinates(dtm1, [2000 - lamps[:, 1], lamps[:, 0] + 2000], order=1) - Z0]))

# flat-colour map (the guide's "flat" stage) and water mask
W = {"motorway": 13, "trunk": 13, "primary": 12, "secondary": 11, "tertiary": 9, "residential": 7.5, "unclassified": 7, "service": 4.5, "living_street": 6,
     "motorway_link": 6, "trunk_link": 6, "primary_link": 6, "secondary_link": 6, "footway": 2, "path": 2, "cycleway": 2.6, "pedestrian": 4, "steps": 2}
L = [(t, g) for _, t, g in osm["lines"]]
GREEN = {"grass", "recreation_ground", "village_green", "cemetery", "meadow"}; PARK = {"park", "pitch", "garden", "golf_course", "playground", "nature_reserve"}


def flat(half, res, path):
    n = int(2 * half / res); tr = from_origin(-half, half, res, res)
    sh = [(g, 1) for t, g in A if t.get("landuse") == "residential"]
    sh += [(g, 2) for t, g in A if t.get("landuse") in GREEN or t.get("leisure") in PARK or t.get("natural") in ("grassland", "scrub")]
    sh += [(g, 3) for t, g in A if t.get("natural") == "wood" or t.get("landuse") == "forest"]
    sh += [(g, 4) for t, g in A if t.get("amenity") == "parking"]
    sh += [(g, 5) for g in water]
    sh += [(g.buffer(W[t["highway"]] / 2), 7 if W[t["highway"]] < 4.2 else 6) for t, g in sorted((x for x in L if x[0].get("highway") in W and x[0].get("tunnel") != "yes"), key=lambda x: W[x[0]["highway"]])]
    sh += [(g.buffer(1.6), 8) for t, g in L if t.get("railway") in ("light_rail", "rail")]
    a = rasterize([s for s in sh if not s[0].is_empty], (n, n), transform=tr, dtype="u1")
    pal = np.array([(168, 164, 142), (160, 160, 140), (112, 146, 82), (84, 120, 66), (112, 113, 116), (74, 122, 158), (70, 72, 77), (190, 184, 172), (96, 88, 82)], "u1")
    Image.fromarray(pal[a]).save(path)


flat(1700, .25, CACHE / "flat_sharp.png"); flat(FULL_HALF, 1.5, CACHE / "flat_mid.png")
Image.fromarray(ras(water, FULL_HALF, 2.0) * 255).save(CACHE / "water_mid.png")
