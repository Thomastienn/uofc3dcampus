"""How good is the shape guessed for a stair no plan draws (viewer/src/interior/planProps/stairs.ts guess)? Read-only.

Usage: python3 scripts/check_stair_guess.py     (some seconds; needs data/graph and node)

Stairs that a plan does draw are guessed with every line of their shaft hidden, and the guess is laid over what is drawn.
The rules by hand were made on the buildings in TUNED; the scores are of the others. The models learn from every building
but the one they are asked about. None beat the guess in use by more than chance on 2026-12-23. Two questions:
- the shape: the share of the ground under the drawn or the guessed flights that is under both. The model picks a layout.
- which flight is the first one up, asked where the floor's plan marks it with its break line. The rule in use since
  2026-12-23 (stairs.ts sided) took over from the shortest walk alone, which was right for 41%: a gain of 23 points,
  within chance (95%: -8 to +42), taken as the best guess there is.
"""
import collections
import json
import pathlib
import subprocess
import tempfile

import numpy as np
import shapely

import predict

ROOT = pathlib.Path(__file__).resolve().parent.parent
TUNED = set("AD BI CCIT CHC CHD CHG DC ENA ENC ENF ENG HSC KNA MEB MH MS MSC OO".split())
PULL = 10


def local(f, x, z):
    """x, z in f's frame: across, along."""
    return (x - f["x"]) * f["uz"] - (z - f["z"]) * f["ux"], (x - f["x"]) * f["ux"] + (z - f["z"]) * f["uz"]


def flight(r, across, along, w, d):
    return dict(x=r["x"] + across * r["uz"] + along * r["ux"], z=r["z"] - across * r["ux"] + along * r["uz"], ux=r["ux"], uz=r["uz"], w=w, d=d)


def cos(f, g):
    return f["ux"] * g["ux"] + f["uz"] * g["uz"]


def ground(run):
    """What the flights of run stand over."""
    return shapely.union_all([shapely.Polygon([(f["x"] + v * f["w"] / 2 * f["uz"] + u * f["d"] / 2 * f["ux"], f["z"] - v * f["w"] / 2 * f["ux"] + u * f["d"] / 2 * f["uz"])
                                               for v, u in ((-1, -1), (1, -1), (1, 1), (-1, 1))]) for f in run])


def shared(a, b):
    """Ground under both the flights of a and of b, over the ground under either."""
    a, b = ground(a), ground(b)
    return a.intersection(b).area / a.union(b).area


def in_door(r, s):
    """Which end of r the doors are at: -1 to 1, along it."""
    at = [local(r, *p)[1] / (r["d"] / 2) for p in s["doors"] + s["doorsAbove"]]
    return float(np.mean(np.clip(at, -1, 1))) if at else 0.0


def pair(r, up):
    """Two flights by hand: a rail's gap between them, and the landing where they turn, at the up (1 or -1) end, as deep as one is wide."""
    w = min(1.6, (r["w"] - 0.2) / 2)
    landing = min(w + 0.2, r["d"] / 3)
    d = min(max(2.5, min(3.2, r["d"] - 2 * landing)), r["d"] - landing)
    return [flight(r, k * (r["w"] - w) / 2, up * (r["d"] / 2 - landing - d / 2), w, d) for k in (-1, 1)]


def by_hand(s):
    """The guess in use, its two flights placed by pair: in the floor above's rectangle where that is larger, as either plan
    may show part of the well only, unless they would stand past this floor's walls."""
    if len(s["guess"]) != 2:
        return s["guess"]
    own, above, walls = s["own"], s["above"] or s["own"], shapely.Polygon(s["poly"]).buffer(0.3)
    fits = above["w"] * above["d"] > own["w"] * own["d"] and all(walls.covers(ground(pair(above, up))) for up in (-1, 1))
    r = above if fits else own
    return pair(r, 1 if cos(s["guess"][0], r) > 0 else -1)


def layouts(s):
    """{layout: its flights}."""
    r = s["own"]
    turned = dict(r, ux=r["uz"], uz=-r["ux"], w=r["d"], d=r["w"])
    w, up = min(1.6, (r["w"] - 0.1) / 2), -1 if in_door(r, s) > 0 else 1
    long = max(1, r["d"] - w - 1.2)
    sides = [flight(r, k * (r["w"] - w) / 2, up * (r["d"] / 2 - w - long / 2), w, long) for k in (-1, 1)]
    end = flight(turned, -up * (r["d"] - w) / 2, 0, w, max(0.8, r["w"] - w))  # along the wall across from the doors
    one = [flight(r, 0, 0, min(1.8, r["w"] - 0.1), max(1, r["d"] - 2.4))]
    return {"in use": s["guess"], "by hand": by_hand(s), "one": one, "across": pair(turned, 1),
            "left corner": [sides[0], end], "right corner": [sides[1], end], "round": [*sides, end]}


def shape_ask(s):
    """What each layout would score, and the question put to the model: a layout's numbers are the well's, in its own columns."""
    r, runs, area = s["own"], layouts(s), shapely.Polygon(s["poly"]).area
    well = [1, r["w"], r["d"] / r["w"], r["w"] * r["d"] / area, abs(in_door(r, s))]
    score = {k: shared(s["drawn"], run) for k, run in runs.items()}
    names = ["by hand", "one", "across", "corner", "round"]
    return score, predict.Ask("", s["building"], {k: [n if k.endswith(name) else 0 for name in names for n in well] for k in runs},
                              frozenset(k for k in score if score[k] > max(score.values()) - 0.02))


def swap(run):
    """The other of two flights first, the same way up."""
    a, b = run
    return [{**b, "ux": a["ux"], "uz": a["uz"]}, {**a, "ux": b["ux"], "uz": b["uz"]}]


def signs(s, run):
    """What may tell the first flight up: metres from a door to its foot, from the last one's head to a door above, whether it
    is the one on the right, and whether the door is on its side of the well (1), the other's (-1) or in the middle."""
    def near(f, k, doors):
        x, z = f["x"] + k * f["ux"] * f["d"] / 2, f["z"] + k * f["uz"] * f["d"] / 2
        return min(((np.hypot(x - p[0], z - p[1]), *p) for p in doors), default=(0, f["x"], f["z"]))
    a, b = run
    foot, head, over = near(a, -1, s["doors"]), near(b, 1, s["doorsAbove"]), local(a, b["x"], b["z"])[0]
    off = (over / 2 - local(a, *foot[1:])[0]) * np.sign(over) if s["doors"] else 0
    return [foot[0], head[0], float(over > 0), float(np.sign(off) * (abs(off) > 0.3))]


def first_ask(s, shaft):
    """The guess as it is, or the other flight first. A stair climbs alike on every floor, so their numbers are averaged."""
    ways = {"in use": list, **({"other": swap} if len(s["guess"]) == 2 else {})}
    pairs = [q for q in shaft if len(q["guess"]) == 2]
    t = s["drawn"][0]
    right = frozenset(k for k, way in ways.items() if cos(f := way(s["guess"])[0], t) > 0.9 and abs(local(t, f["x"], f["z"])[0]) < t["w"] / 2)
    return predict.Ask("", s["building"], {k: np.mean([signs(q, way(q["guess"])) for q in pairs], 0).tolist() if len(ways) > 1 else [0] * 4 for k, way in ways.items()}, right)


def held_out(asks, i):
    """The model's first answer to each of asks numbered i, learnt from the other buildings."""
    model = {b: predict.fit([a for a in asks if a.about != b], PULL) for b in {asks[k].about for k in i}}
    return [predict.first(model[asks[k].about](asks[k].candidates))[0] for k in i]


def compare(lost, about):
    for k in list(lost)[1:]:
        print(f"  {k} over in use: {{:+.3f}} (95%: {{:+.3f}} to {{:+.3f}})".format(*predict.better(lost["in use"], lost[k], about)))


def main():
    with tempfile.TemporaryDirectory() as d:
        subprocess.run(["node", ROOT / "viewer/bake/auditStairs.ts", f"{d}/stairs.json"], check=True)
        stairs = json.loads(pathlib.Path(d, "stairs.json").read_text())
    unknown = collections.Counter(s["building"] for s in stairs if s["guessed"])
    print(f"{unknown.total()} stairs guessed in {len(unknown)} buildings:", ", ".join(f"{b} {n}" for b, n in unknown.most_common()))

    known = [s for s in stairs if s["drawn"]]
    test = [i for i, s in enumerate(known) if s["building"] not in TUNED]
    about = [known[i]["building"] for i in test]
    print(f"\nShape: {len(test)} of {len(known)} drawn stairs, in {len(set(about))} buildings")
    scores, asks = zip(*map(shape_ask, known))
    lost = {}
    for name, picks in {"in use": ["in use"] * len(test), "by hand": ["by hand"] * len(test), "model": held_out(asks, test)}.items():
        lost[name] = [1 - scores[i][k] for k, i in zip(picks, test)]
        runs = [(known[i]["drawn"], layouts(known[i])[k]) for k, i in zip(picks, test)]
        print(f"  {name:8} shared ground {1 - np.mean(lost[name]):.3f}, right number of flights {np.mean([len(a) == len(b) for a, b in runs]):.3f},"
              f" right axis {np.mean([abs(cos(a[0], b[0])) > 0.9 for a, b in runs]):.3f}")
    compare(lost, about)

    shafts = collections.defaultdict(list)
    for s in stairs:
        shafts[s["shaft"]].append(s)
    asks = [first_ask(s, shafts[s["shaft"]]) for s in known if s["marked"]]
    test = [i for i, a in enumerate(asks) if a.about not in TUNED]
    about = [asks[i].about for i in test]
    lost = {"in use": [int("in use" not in asks[i].right) for i in test],
            "model": [int(k not in asks[i].right) for i, k in zip(test, held_out(asks, test))]}
    print(f"\nThe first flight up, where a plan marks it: {len(test)} stairs in {len(set(about))} buildings")
    marked = [s for s in known if s["marked"] and s["building"] not in TUNED]
    print(f"  climbs the right way, whichever flight it is: {np.mean([cos(s['guess'][0], s['drawn'][0]) > 0.9 for s in marked]):.2f}")
    print("  right:", ", ".join(f"{k} {1 - np.mean(v):.2f}" for k, v in lost.items()))
    compare(lost, about)


if __name__ == "__main__":
    main()
