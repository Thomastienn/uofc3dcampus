"""Which of the trees between the LiDAR's tops are conifers -> data/tree_conifers.json (scripts/fetch_trees.py --gaps).

Needs scikit-learn and data/ref/canopy.npy. Reads data/trees.json and the City's aerial of Sep 2026 (scripts/count_parked.py: 9 cm a pixel;
free to view, not to redistribute, so tiles stay in gitignored data/ref). Learns on the trees whose kind is known (City of Calgary records,
data/tree_survey.json) from the colour of the crown in the photo and how the canopy falls away around it, then lists the trees of the gaps
it is more than SURE are conifers. It prints how often that is right on blocks of ground it did not learn from.
Usage: python3 scripts/trace_tree_kinds.py
"""
import json
import zlib
from datetime import date

import numpy as np
from scipy import ndimage as nd
from sklearn.ensemble import RandomForestClassifier

import build_layout
import fetch_city_trees
from build_shrubs import CORE
from count_parked import metres_per_pixel, mosaic, pixel
from fetch_satellite import DATA, to_latlon
from fetch_trees import CANOPY, known

SURE = 0.8
STRIP = 215  # m of the photo in memory at once
BLOCK, FOLDS = 120, 7  # m: trees planted together are of one kind, so whole blocks are held back


def look(photo, canopy, x, z, high, r):
    """What a tree looks like from above. photo: its crown, a square of r pixels each way from it; canopy: metres, a cell each metre; x, z: its cell."""
    light, round_ = photo.mean(2), np.hypot(*np.mgrid[-r:r + 1, -r:r + 1]) <= r
    crown = photo[round_]
    lit = crown[crown.mean(1) >= np.median(crown.mean(1))].mean(0)
    mean = crown.mean(0)
    near, far = canopy[z - 4:z + 5, x - 4:x + 5], np.hypot(*np.mgrid[-4:5, -4:5])
    top = near[3:6, 3:6].max()
    return [high, *mean / (mean.sum() + 1), *lit / (lit.sum() + 1), mean.mean(), lit.mean(), light[round_].std() / (mean.mean() + 1),
            np.percentile(light[round_], 10), np.abs(np.diff(light, axis=1)).mean(),
            *((top - np.median(near[np.abs(far - ring) < 0.5])) / max(high, 1) for ring in (1, 2, 3, 4)), near[far < 2.5].std()]


def looks(trees):
    """{row: look()} of the trees of the campus core."""
    t, canopy, out = json.loads((DATA / "terrain.json").read_text()), np.load(CANOPY), {}
    xz, (x0, z0, w, h) = build_layout.to_world([r[:2] for r in trees]), CORE
    scale = metres_per_pixel(trees[0][0])
    for top in range(z0, z0 + h, STRIP):
        lat, lon = to_latlon(np.array([x0, x0 + w]), np.array([top - 9, top + STRIP + 9]))
        image, px, py = mosaic("2026", {"maxlat": lat[0], "minlat": lat[1], "minlon": lon[0], "maxlon": lon[1]})
        image = nd.uniform_filter(np.asarray(image, np.float32), (3, 3, 1))
        for k in np.flatnonzero((xz[:, 0] >= x0 + 9) & (xz[:, 0] < x0 + w - 9) & (xz[:, 1] >= top) & (xz[:, 1] < min(top + STRIP, z0 + h - 9))):
            u, v = (round(a - b) for a, b in zip(pixel(*trees[k][:2]), (px, py)))
            r = round(np.clip(0.17 * trees[k][2], 1.3, 2.5) / scale / 3)
            crown = image[v - 3 * r:v + 3 * r + 1:3, u - 3 * r:u + 3 * r + 1:3]
            out[int(k)] = look(crown, canopy, int(xz[k, 0] - t["x0"]), int(xz[k, 1] - t["z0"]), trees[k][2], r)
    return out, xz


def main():
    doc = json.loads((DATA / "trees.json").read_text())
    trees, tops = doc["trees"], len(doc["trees"]) - doc["gaps"]
    seen, xz = looks(trees)
    said = known(trees, json.loads((DATA / "tree_survey.json").read_text()), fetch_city_trees.read())
    learn = lambda rows: RandomForestClassifier(300, min_samples_leaf=4, class_weight="balanced", random_state=0, n_jobs=4).fit(
        [seen[k] for k in rows], [said[k] == "c" for k in rows])
    sure = lambda model, rows: model.predict_proba([seen[k] for k in rows])[:, 1]
    rows = np.array([k for k in sorted(said) if k in seen and k < tops])
    fold = np.array([zlib.crc32("{:.0f},{:.0f}".format(*xz[k] // BLOCK).encode()) % FOLDS for k in rows])
    p = np.zeros(len(rows))
    for f in range(FOLDS):
        p[fold == f] = sure(learn(rows[fold != f]), rows[fold == f])
    conifer = np.array([said[k] == "c" for k in rows])
    right, found = conifer[p > SURE].mean(), (p[conifer] > SURE).mean()
    gaps = [k for k in range(tops, len(trees)) if k in seen]
    told = [k for k, q in zip(gaps, sure(learn(rows), gaps)) if q > SURE]
    both = [k for k in told if k in said]
    print(f"{len(rows)} trees of a known kind, {conifer.sum()} of them conifers: a conifer it is sure of is one {right:.0%} of the time, and it finds "
          f"{found:.0%} of them.\n{len(told)} of {len(gaps)} trees of the gaps are conifers; of the {len(both)} with a city record, "
          f"{sum(said[k] == 'c' for k in both)} are")
    (DATA / "tree_conifers.json").write_text(json.dumps({
        "source": "City of Calgary aerial (EagleView Pictometry), 16-18 September 2026, and the canopy of data/trees.json's LiDAR",
        "read": date.today().isoformat(),
        "note": f"scripts/trace_tree_kinds.py: [lat, lon] of the trees between the tops that look like conifers, a guess right about {right:.0%} of the time",
        "conifers": [trees[k][:2] for k in told]}, separators=(",", ":")))


if __name__ == "__main__":
    main()
