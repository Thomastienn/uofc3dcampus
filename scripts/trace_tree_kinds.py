"""Which trees of the campus core are conifers and which are not -> data/tree_kinds.json (scripts/fetch_trees.py --gaps).

Needs scikit-learn and data/ref/canopy.npy. Reads data/trees.json and the City's aerial of Sep 2026 (scripts/count_parked.py: 9 cm a pixel;
free to view, not to redistribute, so tiles stay in gitignored data/ref). Learns on the trees whose kind is known (City of Calgary records,
data/tree_survey.json) from the colour of the crown in the photo and how the canopy falls away around it, then lists the others it has a
firm view of: the LiDAR's tops past TOP either way, where that beats the rule of fetch_trees.py, and the conifers past GAP between them, as
all of those were broadleaf. It prints how often it is right on blocks of ground it did not learn from.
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
from fetch_trees import CANOPY, known, rule

TOP, GAP = 0.7, 0.8  # how sure it must be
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
    conifer, guess = np.array([said[k] == "c" for k in rows]), np.array([kind == "c" for kind in rule([trees[k] for k in rows])])
    both = np.where(p > TOP, True, np.where(p < 1 - TOP, False, guess))
    right = conifer[p > GAP].mean()
    print(f"{len(rows)} trees of a known kind: the rule is right {np.mean(guess == conifer):.0%} of the time, with the photo {np.mean(both == conifer):.0%}; "
          f"past {GAP} a conifer is one {right:.0%} of the time")
    rest = [k for k in seen if k not in said]
    q = dict(zip(rest, sure(learn(rows), rest)))
    conifers = [k for k in rest if q[k] > (TOP if k < tops else GAP)]
    others = [k for k in rest if k < tops and q[k] < 1 - TOP]
    print(f"of {len(rest)} others {len(conifers)} are conifers, {sum(k >= tops for k in conifers)} of them between the tops, and {len(others)} tops are not")
    (DATA / "tree_kinds.json").write_text(json.dumps({
        "source": "City of Calgary aerial (EagleView Pictometry), 16-18 September 2026, and the canopy of data/trees.json's LiDAR",
        "read": date.today().isoformat(),
        "note": f"scripts/trace_tree_kinds.py: c conifers, b broadleaf: [lat, lon] of trees told by their looks from above, a guess. With it the kinds of the "
                f"tops are right about {np.mean(both == conifer):.0%} of the time, and the conifers between the tops {right:.0%}",
        "c": [trees[k][:2] for k in conifers], "b": [trees[k][:2] for k in others]}, separators=(",", ":")))


if __name__ == "__main__":
    main()
