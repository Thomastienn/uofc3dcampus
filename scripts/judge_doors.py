"""How good the guessed doors (nav_guess.py) and exits (nav_building.build_floor) are, on doors that are known. Prints only.

Usage: python3 scripts/judge_doors.py   (about 4 min; reads the plans, data/layout.json, osm_paths.json and, for the mapped exits, data/graph/)

Doors: every room whose doors the plan draws is asked about with those doors hidden and the notches they leave in the outlines
erased, for the notch gives the door away. Exits: every building with mapped exits, with those hidden, and the walkways cut back
10 m from its walls, for mappers draw a path up to each door they map and to no wall without one.
Whole buildings are held out: a third of them (blocks of one complex together) is the final test, the rest is what the model
learns from. On that rest the same comparison is made in four parts, to choose what the model looks at. A guess replaces the
one in use when predict.better's low is above 0 for one of the two errors and the other error does not grow:
- wrong: the guess leads to a space the room has no door to;  metres: from the guess to the nearest real door, at most FAR.
- missed: real exits with no guess within 10 m;  metres: from each guess to the nearest real exit, at most FAR_EXIT.
For doors the model won and nav_guess.py uses it. For exits neither the rule by hand nor the model below was surely better than the
corridor dead ends on the final test (2026-12-23), so the dead ends stay and both are kept here only to be tried again.
The WEIGHTS it prints at the end learn from every building; paste them into nav_guess.py when the plans have changed much."""

import json
import math
import random
from collections import Counter
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

import numpy as np
import shapely
from shapely.geometry import LineString, Point

import build_layout
import nav_entrances
import nav_guess
import predict
from nav_axis import axis, mend
from nav_building import EXIT_GAP, THICK, WALL, by_hand
from nav_doors import DOOR_MIN, WALK, openings, outlines, walled
from nav_geometry import shared_wall

DATA = Path(__file__).resolve().parent.parent / "data"
FAR, FAR_EXIT = 10.0, 30.0
COMPLEX = ("CH", "ED", "EN", "KN")  # blocks of one complex, drawn alike: held out together
JAMB = 0.35  # m, a wall's thickness: an edge no longer than the door between two steps this short is the door's notch
# the same numbers weighted by hand: the room it is numbered after, else a corridor, on a long wall and close to a corner
BY_HAND = dict(zip(nav_guess.WEIGHTS, (2, 0, 0, 3, 0, 0.5, 0.4, 0.4, -0.05)))
APART = 8.0  # m, two exits closer than this are one (nav_entrances.SAME)
AT_WALL = 3.0  # m, a corridor or stair this close to the outer wall may have a door in it
JOINED = 1.5  # m, another building this close to the outer wall: no way outside there
TOUCHES = 0.7  # m, a corridor this close to the outer wall runs up to it
OUTSIDE = (0.5, -1, -3)  # what counts for an exit, by hand: the corridor runs up to the wall, log(m to a way outside), another building there


def about(bid):
    return bid[:2] if bid[:2] in COMPLEX else bid


def erase(p, mid, ang, width):
    """p without the notch its door at mid makes through the wall, so that the outline does not show where the door is."""
    p, r = p if p.is_valid else p.buffer(0), width / 2 + 0.05
    near = p.intersection(mid.buffer(4, cap_style="square"))
    wide = near.buffer(-r, join_style="mitre").buffer(r + 0.01, join_style="mitre").buffer(0)
    if wide.distance(mid) > 1:  # a room no wider than its door: move the whole wall back
        u = np.array([math.cos(ang), math.sin(ang)]) * r
        return p.difference(LineString([np.array([mid.x, mid.y]) - u, np.array([mid.x, mid.y]) + u]).buffer(0.07, cap_style="flat"))
    notch = [g for g in shapely.get_parts(near.difference(wide)) if g.distance(mid) < 0.05 and g.area / width <= 0.6]
    return p.difference(shapely.union_all(notch).buffer(0.001)) if notch else p


def shows(p, mid, width):
    """Whether p's outline, as nav_guess sees it, still has the notch."""
    if p.is_empty:
        return True
    ring = min(shapely.get_parts(p.simplify(nav_guess.STRAIGHT).boundary), key=lambda g: g.distance(mid))
    c = shapely.get_coordinates(ring)
    edges = [LineString(e) for e in zip(c, c[1:])]
    k = min(range(len(edges)), key=lambda k: edges[k].distance(mid))
    return edges[k].length <= width + 0.3 and min(edges[k - 1].length, edges[(k + 1) % len(edges)].length) < JAMB


def longest_wall(plan, i, beyond, grown):
    """The rule used until 2026-12: the middle of the longest wall shared with a corridor, else with a room, else what is nearest."""
    p, r = plan.outlines[i], plan.halls
    found = [(*shared_wall(p, grown(k)), k) for k in plan.tree.query(p, predicate="dwithin", distance=WALL + 0.1) if r[k]]
    found = [t for t in found if t[0] >= DOOR_MIN]
    if not found:
        mine = p.buffer(WALL)
        found = [(*max(shared_wall(p, plan.outlines[k].buffer(WALL)), shared_wall(plan.outlines[k], mine), key=lambda t: t[0]), k)
                 for k in plan.tree.query(mine) if not r[k] and k in beyond]
        found = [t for t in found if t[0] >= DOOR_MIN]
    if found:
        _, mid, _, k = max(found, key=lambda t: t[0])
        return k, mid.x, mid.y
    near = [(not r[k], p.distance(plan.outlines[k]), k) for k in plan.tree.query(p, predicate="dwithin", distance=THICK) if k in beyond]
    if near:
        mid = shapely.shortest_line(p, plan.outlines[min(near)[2]]).interpolate(0.5, normalized=True)
        return min(near)[2], mid.x, mid.y
    return None



def questions(floor, xf):
    """[(the floor's nav_guess.Plan, the room, its table, the spaces a door may lead to, its real doors (space, x, z), the longest
    wall's guess)] of a floor."""
    spaces, walk, parts = outlines(floor, xf)
    rooms = [(s, p) for s, p in spaces if s["kind"] not in WALK]
    if not rooms:
        return []
    shapes, halls = [p for _, p in rooms] + parts, [False] * len(rooms) + [True] * len(parts)
    doors, skip = [], set()  # skip: rooms with an opening that is no doorway, or a notch that would not go
    for i, j, mid, ang, width in openings(spaces, walk, walled(floor, xf)):
        j = j if j is not None else next((len(rooms) + k for k, p in enumerate(parts) if p.distance(mid) <= WALL), None)
        if j is None:
            continue
        doors.append((i, int(j), mid.x, mid.y))
        if not width:
            skip |= {i, j}
            continue
        for k in (i, j):
            shapes[k] = erase(shapes[k], mid, ang, width)
        skip |= {k for k in (i, j) if not halls[k] and shows(shapes[k], mid, width)}
    plan = nav_guess.Plan(shapes, halls, [s.get("label") or "" for s, _ in rooms] + [""] * len(parts), doors)
    grown, out = {}, []

    def reach(start, without):
        seen, todo = {start}, [start]
        while todo:
            for q, _, _ in plan.at.get(todo.pop(), ()):
                if q != without and q not in seen:
                    seen.add(q), todo.append(q)
        return seen

    for i, (s, _) in enumerate(rooms):
        real = plan.at.get(i, ())
        if s["kind"] in ("stair", "elevator") or i in skip or not real:
            continue
        # the rooms that hang off this one would be cut off with it, so its door does not lead to them
        sides = {q: reach(q, i) for q in {q for q, _, _ in real}}
        rest = max(sides.values(), key=len)
        beyond = set(range(len(shapes))) - {i} - set().union(*(v for v in sides.values() if not v & rest))
        real = [t for t in real if t[0] in beyond]
        old = longest_wall(plan, i, beyond, lambda k: grown.setdefault(k, shapes[k].buffer(WALL + 0.1)))
        if old and set(plan.table(i)[1]) & beyond:
            out.append((plan, i, plan.table(i), beyond, real, old))
    return out


def ask(bid, q):
    """The question as predict.fit learns from it: right are the places on a real door's space within a step of it, else the nearest."""
    _, i, (rows, to, at), beyond, real, _ = q
    far = np.array([min([math.dist(p, t[1:]) for t in real if t[0] == k] or [math.inf]) for k, p in zip(to, at)])
    good = np.nonzero(far <= max(0.6, far.min()))[0] if far.min() < 1.5 else ()
    keep = [k for k, j in enumerate(to) if j in beyond]
    return predict.Ask("", about(bid), {k: rows[k] for k in keep}, frozenset(map(int, good)))


def learn(asks, pull=1.0):
    """predict.fit's weights per unit of each number, so that a sum is all nav_guess needs."""
    one = np.eye(len(next(iter(asks[0].candidates.values()))))
    c = predict.fit(asks, pull)({"none": 0 * one[0], **dict(enumerate(one))})
    return [math.log(c[k] / c["none"]) for k in range(len(one))]


def exit_places(rim, walk, stairs, dead, ways, others):
    """Where an exit may be: (points on the outer wall `rim` near the corridors `walk` or the `stairs`, their numbers in the order of OUTSIDE).
    dead: the points the corridors' dead ends reach on it; ways: the walkways and roads outside; others: the buildings beside it."""
    lines = shapely.get_parts(shapely.line_merge(rim) if rim.geom_type != "LineString" else rim)
    at = [Point(q) for q in dead] + [g.interpolate(t) for g in lines for t in np.arange(0, g.length, 2.0)]
    at = [q for q in at if walk.distance(q) <= AT_WALL or (not stairs.is_empty and stairs.distance(q) <= AT_WALL)]
    far = [0 if ways.is_empty else math.log(ways.distance(q) + 1) for q in at]
    return at, np.array([(walk.distance(q) < TOUCHES, f, not others.is_empty and others.distance(q) < JOINED) for q, f in zip(at, far)], float).reshape(-1, 3)


def exits(rim, walk, stairs, dead, ways, others, weights=OUTSIDE):
    """Guessed ways in, (x, z) on the outer wall: as many as corridor dead ends reach it, the best of exit_places(), APART from each
    other. [] when no dead end or no corridor comes near the wall."""
    at, rows = exit_places(rim, walk, stairs, dead, ways, others)
    out = []
    for k in np.argsort(-(rows @ weights), kind="stable") if len(at) else ():
        if len(out) < len(dead) and all(at[k].distance(o) > APART for o in out):
            out.append(at[k])
    return [(q.x, q.y) for q in out]


def known_exits(index, layout):
    """[(building, its real exits, the old rule's, what exits() takes)] of the buildings with mapped exits: the old rule put one
    where each corridor dead end reaches the outer wall."""
    ways = [LineString(build_layout.to_world(w["ring"])) for w in json.loads((DATA / "osm_paths.json").read_text())["ways"]
            if w.get("indoor") != "yes" and "tunnel" not in w and len(w["ring"]) > 1]
    plans = {b["id"]: by_hand(json.loads((DATA / b["file"]).read_text()), layout[b["id"]]["floors"]) for b in index}
    low = {b: [p for p, _ in nav_entrances.low_floors(plans[b], layout[b]["floors"]).values()] for b in plans}
    out = []
    for b in (b for b in plans if layout[b]["status"] == "placed"):
        doors = [n for n in json.loads((DATA / "graph" / f"{b}.json").read_text())["nodes"] if n["kind"] == "exit" and not n.get("guess") and "out" not in n]
        if not doors:
            continue
        home = Counter(n["floorId"] for n in doors).most_common(1)[0][0]
        real = [tuple(n["point"]) for n in doors if n["floorId"] == home]
        spaces, walk, parts = outlines(next(f for f in plans[b]["floors"] if f["id"] == home), layout[b]["floors"][home])
        shape = shapely.union_all([p.buffer(WALL) for _, p in spaces]).buffer(-WALL)
        rim = shapely.union_all([q.exterior for q in shapely.get_parts(shape)])
        stairs = shapely.union_all([p for s, p in spaces if s["kind"] == "stair"])
        ends, all_of = [], Counter()
        for part in parts:
            lines = axis(part)
            lines += mend(part, lines)
            met = Counter(c for line in lines for c in line)
            all_of += met
            ends += [c for c in met if met[c] == 1]
        to_rim = lambda c: tuple(shapely.get_coordinates(shapely.shortest_line(rim, Point(c)))[0])  # noqa: E731
        dead = [to_rim(c) for c in ends if rim.distance(Point(c)) < EXIT_GAP]
        beside = shapely.union_all([p for o in low if o != b for p in low[o] if shapely.dwithin(p, shape, 10)])
        near = shapely.union_all([w for w in ways if shapely.dwithin(w, shape, 100)]).difference(shape.buffer(10))
        if all_of:
            out.append((b, real, dead or [to_rim(min(all_of, key=lambda c: rim.distance(Point(c))))],
                        (rim, walk, stairs, dead, near, beside)))
    return out


def exit_errors(real, guessed):
    """(share of real exits missed, metres off)"""
    far = np.array([[math.dist(p, q) for q in real] for p in guessed])
    return float((far.min(0) > 10).mean()), float(np.minimum(far.min(1), FAR_EXIT).mean())


def judge_exits(index, layout, final):
    asked = []
    for b, real, old, given in known_exits(index, layout):
        at, rows = exit_places(*given)
        far = [min(q.distance(Point(t)) for t in real) for q in at]
        right = frozenset(k for k, d in enumerate(far) if d <= max(3, min(far))) if far and min(far) < 8 else frozenset()
        asked.append((about(b), predict.Ask("", about(b), dict(enumerate(rows)), right), real, old, given))

    def learnt(part):
        return learn([a[1] for a in part], 3.0)  # few buildings: hold the weights closer to 0

    known = [a for a in asked if a[0] not in final]
    part = {s: k % 4 for k, s in enumerate(sorted({a[0] for a in known}))}
    fits = [learnt([a for a in known if part[a[0]] != k]) for k in range(4)]
    fit = learnt(known)
    for title, test, weights in (("Exits, buildings to learn from, each part by the other three", known, lambda s: fits[part[s]]),
                                 ("Exits, final test", [a for a in asked if a[0] in final], lambda s: fit)):
        scores = [[exit_errors(real, guess(s, given) or old) for s, _, real, old, given in test] for guess in
                  (lambda s, g: None, lambda s, g: exits(*g), lambda s, g: exits(*g, weights(s)))]
        table(title, ("dead ends (old)", "rule by hand", "model"), scores, [a[0] for a in test], ("missed", "metres"))
    print("  model's weights", [round(w, 2) for w in fit])


def errors(q, guess):
    """(wrong space, metres off)"""
    k, x, z = guess
    return float(k not in {t[0] for t in q[4]}), min(FAR, *(math.dist((x, z), t[1:]) for t in q[4]))


def answer(q, weights):
    return errors(q, nav_guess.door(q[0], [q[1]], q[3], weights)[1:])


def doors_of(b):
    bid, file, floors = b
    plans = by_hand(json.loads((DATA / file).read_text()), floors)
    qs = [q for f in plans["floors"] if f["id"] in floors for q in questions(f, floors[f["id"]])]
    hand = list(BY_HAND.values())
    # what the parent needs: the plan itself is large, so the answers that learn nothing are given here
    return bid, [(ask(bid, q), errors(q, q[5]), answer(q, hand), q[1:5], q[0].labels) for q in qs]


class Asked:
    """Stands in for a Plan where nav_guess.door is asked about one room only."""

    def __init__(self, labels, table):
        self.labels, self.table = labels, lambda _: table


def table(title, names, scores, subjects, unit):
    print(f"\n{title}: {len(subjects)} questions, {len(set(subjects))} buildings or complexes")
    for n, e in zip(names, scores):
        print(f"  {n:22}" + "  ".join(f"{u} {v:.3f}" for u, v in zip(unit, np.mean(e, 0))))
    for a, b in ((0, 1), (0, 2), (1, 2)):
        if b < len(names):
            gains = [predict.better(np.array(scores[a])[:, k], np.array(scores[b])[:, k], subjects) for k in (0, 1)]
            print(f"  {names[b]} for {names[a]}: " + "; ".join(f"{u} {-g:+.3f} ({-h:+.3f} to {-lo:+.3f})" for u, (g, lo, h) in zip(unit, gains)))


def main():
    layout = json.loads((DATA / "layout.json").read_text())["buildings"]
    index = [b for b in json.loads((DATA / "campus.json").read_text())["buildings"] if b["id"] in layout]
    with ProcessPoolExecutor(2) as pool:
        got = dict(pool.map(doors_of, [(b["id"], b["file"], layout[b["id"]]["floors"]) for b in index]))
    asked = [(about(b), *q) for b in got for q in got[b]]
    names = sorted({a[0] for a in asked})
    random.Random(0).shuffle(names)
    final = set(names[:len(names) // 3])

    def judge(title, test, learnt):
        """learnt(subject) -> the weights to answer it with."""
        score = [answer((Asked(labels, rest[1]), *rest, None), learnt(s)) for s, _, _, _, rest, labels in test]
        table(title, ("longest wall (old)", "rule by hand", "model"), ([a[2] for a in test], [a[3] for a in test], score), [a[0] for a in test], ("wrong", "metres"))
    known = [a for a in asked if a[0] not in final]
    part = {s: k % 4 for k, s in enumerate(sorted({a[0] for a in known}))}
    fits = [learn([a[1] for a in known if part[a[0]] != k]) for k in range(4)]
    judge("Doors, buildings to learn from, each part by the other three", known, lambda s: fits[part[s]])
    fit = learn([a[1] for a in known])
    judge("Doors, final test", [a for a in asked if a[0] in final], lambda s: fit)
    judge_exits(index, layout, final)
    print("\nWEIGHTS =", dict(zip(nav_guess.WEIGHTS, (round(w, 2) for w in learn([a[1] for a in asked])))))


if __name__ == "__main__":
    main()
