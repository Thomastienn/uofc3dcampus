"""Where a door is when no source draws it: a guess for nav_building.build_floor, which marks each one `guess`.

A room the plans give no way in gets one door, so that it can be reached. Every door-wide place on its straight walls with
another space behind it is a candidate, and a trained model (predict.fit) picks one from what the plan says about each: what
is behind the wall, how far the corner is, where the drawn doors nearby are, the room numbers. It learned from the rooms whose
doors the plans do draw. judge_doors.py hides those doors, compares the model with the rules it replaced on buildings it has
not seen, and prints the WEIGHTS to paste here. The weights are constants so that one building's graph does not depend on every
other building's plan."""

import math
import re

import numpy as np
import shapely

REACH = 0.6  # m, farthest space behind a wall: the thickest wall between neighbours
WIDE = 0.6  # m, the narrowest door, and how far the middle of one is from the corner it stands beside
EVERY = 0.5  # m between the places tried along a wall
STRAIGHT = 0.1  # m, an outline's steps smaller than this are no corner: door frames stand out as much
# per number of table(), in its order. Refit with: python3 scripts/judge_doors.py
WEIGHTS = {"corridor": 3.89, "corridor, by room size": 0.45, "room, by doors": 2.01, "parent": 3.31, "sibling": 1.27, "wall": -0.81,
           "in the corner": 1.15, "near the corner": 1.67, "next door": -0.95}
NUMBER = re.compile(r"[A-Z]*0*(\d+)([A-Z]*)$")  # a room number and its suffix: 213 and A, of the room 213A inside 213
# shafts, plant and custodial rooms, washrooms, elevators and stairs: no way to another room. Of the 11,990 rooms with a drawn door, 51
# have none but on a stair or elevator
PRIVATE = re.compile(r"\d[UVWXY]$")


def places(p):
    """Door-wide places on p's straight walls: rows of x, z, the way out of p (unit x, z), metres along the wall, the wall's
    length, the wall's number."""
    out, wall = [], 0
    for ring in shapely.get_parts(p.simplify(STRAIGHT).boundary):
        c = shapely.get_coordinates(ring)
        for a, b in zip(c, c[1:]):
            long, wall = math.dist(a, b), wall + 1
            if long < WIDE:
                continue
            u = (b - a) / long
            n = max(1, round((long - 2 * WIDE) / EVERY) + 1)
            for t in np.linspace(WIDE, long - WIDE, n) if long > 2 * WIDE and n > 1 else [long / 2]:
                out.append((*(a + t * u), u[1], -u[0], t, long, wall))
    out = np.array(out).reshape(-1, 7)
    inward = shapely.contains_xy(p, *(out[:, :2] + 1.2 * STRAIGHT * out[:, 2:4]).T)
    out[inward, 2:4] *= -1
    return out


def number(label):
    m = NUMBER.match(label or "")
    return (m[1], m[2]) if m else (None, "")


class Plan:
    """One floor as the guess sees it. outlines: its rooms' and corridor parts'; halls: which are corridors; labels: the room
    numbers; doors: the drawn ones, (a, b, x, z) with a and b the spaces they join."""

    def __init__(self, outlines, halls, labels, doors):
        self.outlines, self.halls, self.labels, self.doors = outlines, np.array(halls, bool), labels, doors
        self.tree = shapely.STRtree(outlines)
        self.known = {}  # table() of each room asked for
        self.at = {}  # space -> [(the space its door leads to, x, z)]
        for a, b, x, z in doors:
            self.at.setdefault(a, []).append((b, x, z)), self.at.setdefault(b, []).append((a, x, z))

    def table(self, i):
        if i not in self.known:
            self.known[i] = self.numbers(i)
        return self.known[i]

    def numbers(self, i):
        """Room i's candidates: (their numbers, the space behind each, their x and z). Doors of i itself are left out of the numbers."""
        p, spot = self.outlines[i], places(self.outlines[i])
        a, b = self.tree.query(shapely.linestrings(np.stack([spot[:, :2] - 0.02 * spot[:, 2:4], spot[:, :2] + REACH * spot[:, 2:4]], 1)), predicate="intersects")
        gap = shapely.distance(shapely.points(spot[a, :2]), np.array(self.outlines, object)[b])
        behind = {}  # the nearest space straight out of each place
        for d, k, j in sorted(zip(gap.round(3), a.tolist(), b.tolist())):
            if j != i:
                behind.setdefault(k, j)
        keep = sorted(behind)
        spot, to = spot[keep], np.array([behind[k] for k in keep], int)
        rows, (mine, suffix) = np.zeros((len(to), len(WEIGHTS))), number(self.labels[i])
        # the stretch of one wall with one space behind it that each place is on
        new = [k > 0 and (keep[k] != keep[k - 1] + 1 or to[k] != to[k - 1] or spot[k, 6] != spot[k - 1, 6]) for k in range(len(to))]
        run = np.cumsum(new)
        for k, j in enumerate(to):
            here = spot[run == run[k], 4]
            near = [(x, z) for q, x, z in self.at.get(j, ()) if q != i]
            theirs, tail = number(self.labels[j])
            corner = min(spot[k, 4], spot[k, 5] - spot[k, 4])
            hall = self.halls[j]
            rows[k] = (hall, hall * math.log(p.area + 1), (not hall) * math.log(len({q for q, _, _ in self.at.get(j, ())} - {i}) + 1),
                       bool(mine and suffix and theirs == mine and not tail), bool(mine and theirs == mine and tail),
                       math.log(here.max() - here.min() + min(1, spot[k, 5]) + 0.5), corner < 0.7, 0.7 <= corner < 1.2,
                       math.log(min([math.dist(spot[k, :2], q) for q in near] + [9]) + 0.3))
        return rows, to, spot[:, :2]


def door(plan, rooms, beyond, weights=None):
    """The likeliest door out of `rooms`: (room, the space behind it, x, z), or None when no wall of theirs has a space of `beyond`
    behind it. First the space is chosen, by the chance of all places on it, then the place. A way through a PRIVATE one is
    taken only when there is no other."""
    of = np.concatenate([np.full(len(plan.table(i)[1]), i) for i in rooms] or [np.zeros(0, int)])
    if not len(of):
        return None
    rows, to, at = (np.concatenate([plan.table(i)[k] for i in rooms]) for k in range(3))
    ok = np.isin(to, list(beyond))
    best = ok & ~np.array([bool(PRIVATE.search(plan.labels[j])) for j in to], bool)
    ok = best if best.any() else ok
    if not ok.any():
        return None
    s = rows @ (list(WEIGHTS.values()) if weights is None else weights)
    chance = np.where(ok, np.exp(s - s[ok].max()), 0)
    k = np.argmax(np.where(to == np.argmax(np.bincount(to, chance)), chance, -1))
    return int(of[k]), int(to[k]), *map(float, at[k])
