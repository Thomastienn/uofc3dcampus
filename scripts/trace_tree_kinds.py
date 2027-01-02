"""Which trees of the campus core are conifers and which are not -> data/tree_kinds.json (scripts/fetch_trees.py --gaps).

Needs scikit-learn and data/ref/canopy.npy. Reads data/trees.json and the City's aerial of Sep 2026 (scripts/count_parked.py: 9 cm a pixel;
free to view, not to redistribute, so tiles stay in gitignored data/ref). Learns on the trees whose kind is known (City of Calgary records,
data/tree_survey.json) from the colour of the crown in the photo and how the canopy falls away around it, then lists the others it is sure
the rule of fetch_trees.py has wrong: the LiDAR's tops past TOP either way, and the conifers past GAP between them, where that rule says
broadleaf of all. It prints how often it is right on blocks of ground it did not learn from.
Usage: python3 scripts/trace_tree_kinds.py
"""
import json
import zlib
from datetime import date

import numpy as np
from scipy import ndimage as nd

import build_layout
import fetch_city_trees
import predict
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


def told(sure, guess, tops):
    """The kind of each tree: True a conifer, False not, None as it was. sure: 0 to 1; guess: what the rule says; tops: False for a tree between them."""
    return [None if (1 - TOP <= p <= TOP if top else p <= GAP) or (top and g == (p > TOP)) else bool(p > TOP) for p, g, top in zip(sure, guess, tops)]


def main():
    from sklearn.ensemble import RandomForestClassifier  # here, so look() is tested without it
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
    both = np.array([g if t is None else t for g, t in zip(guess, told(p, guess, [True] * len(rows)))])
    city, blocks = np.array([len(trees[k]) > 4 for k in rows]), np.array(["{:.0f},{:.0f}".format(*xz[k] // BLOCK) for k in rows])
    print(f"{len(rows)} trees of a known kind, in blocks it did not learn from:")
    for what, m in (("all", city | True), ("on campus, by the survey", ~city), ("by city records", city)):
        gain, low, high = predict.better(guess[m] != conifer[m], both[m] != conifer[m], blocks[m])
        print(f"  {what} ({m.sum()} trees): right {np.mean(both[m] == conifer[m]):.1%}, the rule {np.mean(guess[m] == conifer[m]):.1%}, gain {gain:+.1%} "
              f"({low:+.1%} to {high:+.1%}); past {GAP} {conifer[m & (p > GAP)].mean():.0%} of {(m & (p > GAP)).sum()} are conifers")
    rest = [k for k in seen if k not in said]
    kinds = dict(zip(rest, told(sure(learn(rows), rest), [kind == "c" for kind in rule([trees[k] for k in rest])], [k < tops for k in rest])))
    conifers, others = ([k for k in rest if kinds[k] is kind] for kind in (True, False))
    print(f"of {len(rest)} others {len(conifers)} turn into conifers, {sum(k >= tops for k in conifers)} of them between the tops, and {len(others)} into broadleaf")
    (DATA / "tree_kinds.json").write_text(json.dumps({
        "source": "City of Calgary aerial (EagleView Pictometry), 16-18 September 2026, and the canopy of data/trees.json's LiDAR",
        "read": date.today().isoformat(),
        "note": f"scripts/trace_tree_kinds.py: c conifers, b broadleaf: [lat, lon] of trees told by their looks from above, where the LiDAR's shape says otherwise: "
                f"a guess. With it the kinds of the tops are right about {np.mean(both == conifer):.0%} of the time",
        "c": [trees[k][:2] for k in conifers], "b": [trees[k][:2] for k in others]}, separators=(",", ":")))


if __name__ == "__main__":
    main()
