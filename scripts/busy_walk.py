"""People walking through the halls when classes change, for build_busy.py: which way they go between any two places, and how many
go when. Reads data/graph, the classrooms and the car parks.

Nobody has counted walkers on campus, so how people go is assumed, and only how a hall compares with its own busiest time is kept.
With another value for one number below, or in busy_stay.py, 75% to 100% of the levels of halls stay the same, 72% with five changed at once.
"""
import numpy as np
from scipy.sparse import coo_matrix

import analysis_data as data
import analysis_graph as graphs
from build_layout import to_world
from busy_stay import eating, spots

OPENS, HALVES = 16, 28  # half hours from midnight to 8:00, and from then to 22:00
CHANGES = HALVES + 1
STAY_IN, SPREAD = 2, .7  # minutes longer at which half the people still take the way indoors, and how sharply that turns
TRAIN, HOMES = (51.0802, -114.1231), (51.0748, -114.1336)  # University station, the residences
LOT = 100  # stalls from which a car park counts
# the rush at a change lasts 20 minutes (University of Georgia), here from 15 before it, when classes end, to 5 after; between two
# changes 2 to 4 times fewer walk (University of New Brunswick's counts, 2023)
RUSH, LULL = (5 / 20, 15 / 20), 1 / 3
BY_TRAIN, BY_CAR = .45, .4  # of those who come to campus or leave it
HALL = ("MSC", "MH")  # MacEwan Student Centre and Hall, one place to those who walk there


def ends(graph, classrooms):
    """[(place, node, weight)]: a building by its classrooms, and where else people come from and go to."""
    out = [(c["building"], graph.index[c["id"]], c["seats"]) for c in classrooms if c["id"] in graph.index]
    pick = np.random.default_rng(0)
    for place, building in (("@hall", "MSC"), ("@library", "TFDL")):
        halls = np.flatnonzero((graph.node_kind == "corridor") & (graph.building == building))
        out += [(place, int(i), 1) for i in pick.choice(halls, 8, replace=False)]
    outside = np.flatnonzero(graph.floor == "outdoor")
    lots = [("@car", x["lat"], x["lon"], x["stalls"]["n"]) for x in data.read("parking.json")["lots"] if (x["stalls"] or {}).get("n", 0) >= LOT]
    for place, lat, lon, weight in [("@train", *TRAIN, 1), ("@home", *HOMES, 1), *lots]:
        at = to_world([[lat, lon]])[0]
        out.append((place, int(outside[np.hypot(*(graph.point[outside] - at).T).argmin()]), weight))
    return out


def in_half_hours(walks):
    """(place, day * half hour): people walking there during it, of (place, day * change): the rush after the change it starts at,
    the one before the change it ends at, and those who walk in the 10 minutes between."""
    changes = walks.reshape(len(walks), -1, CHANGES)
    near = np.pad(changes, ((0, 0), (0, 0), (1, 1)))
    lull = LULL * np.maximum(changes, np.maximum(near[..., :-2], near[..., 2:]))
    rush = np.maximum(changes, lull)
    return (RUSH[0] * rush[..., :-1] + RUSH[1] * rush[..., 1:] + (lull[..., :-1] + lull[..., 1:]) / 4).reshape(len(walks), -1)


def at_changes(load, on):
    """(students whose class ends, students whose class starts), each (place, change of the week). load: (class, place) students; on:
    (class, day, half hour), 1 while it meets. Change 0 is a day's 8:00, change k the start of its k-th half hour after."""
    gap = np.zeros((*on.shape[:2], 1))
    after, before = np.concatenate([on, gap], 2), np.concatenate([gap, on], 2)
    return [load.T @ when.reshape(len(on), -1) for when in (before * (1 - after), after * (1 - before))]


def to_class(ended, starting, straight):
    """(from, to, change): the students who go straight from one class to another, `straight` of them at each change."""
    return np.einsum("ik,jk->ijk", ended / np.maximum(ended.sum(0), 1), starting / np.maximum(starting.sum(0), 1)) * straight


class Ways:
    """The halls in pieces (a, b: their two nodes) and `share`: of the walks from one place to another, row
    from * len(places) + to, the share that passes each piece. through: the same for each building, by the part of a half hour the walk is in it."""

    def __init__(self, graph, classrooms):
        self.graph = graph
        self.food, self.seats = spots()
        place, node, weight = zip(*ends(graph, classrooms))
        self.places = sorted(set(place))
        at, weight, n = np.array([self.places.index(p) for p in place]), np.array(weight, float), len(self.places)
        best, inside = (graphs.Trips(graph, node, node, graph.prices(indoors=i)) for i in (False, True))
        longer = np.where(inside.cost < graphs.BEHIND_A_CARD, (inside.cost - best.cost) / graphs.PACE, np.inf)
        indoors = 1 / (1 + np.exp(np.clip((longer - STAY_IN) / SPREAD, -50, 50)))
        w = np.outer(weight, weight) * (at[:, None] != at) * (best.cost < graphs.BEHIND_A_CARD)
        total = np.zeros((n, n))
        np.add.at(total, (at[:, None], at[None]), w)
        rows, keys, parts = [], [], []
        for s, t in np.argwhere(w):
            for trips, part in ((best, 1 - indoors[s, t]), (inside, indoors[s, t])):
                if part > .02:
                    path = trips.path(s, t).astype(np.int64)
                    keys.append(np.minimum(path[:-1], path[1:]) * graph.n + np.maximum(path[:-1], path[1:]))
                    rows.append(np.full(len(path) - 1, at[s] * n + at[t]))
                    parts.append(np.full(len(path) - 1, part * w[s, t] / total[at[s], at[t]], np.float32))
        pieces, column = np.unique(np.concatenate(keys), return_inverse=True)
        self.a, self.b = pieces // graph.n, pieces % graph.n
        self.share = coo_matrix((np.concatenate(parts), (np.concatenate(rows), column)), shape=(n * n, len(pieces))).tocsr()
        inside_of = np.where(graph.building[self.a] == graph.building[self.b], graph.building[self.a], "")
        columns = self.share.tocsc()
        # of a half hour, how long a walk between two places is in a building
        long = np.hypot(*(graph.point[self.a] - graph.point[self.b]).T) / graphs.PACE / 30
        self.through = {b: columns[:, (at := np.flatnonzero(inside_of == b))] @ long[at] for b in sorted(set(inside_of) - {""})}
        hall = (graph.floor[self.a] == graph.floor[self.b]) & (graph.floor[self.a] != "outdoor") & ~graph.space[self.a] & ~graph.space[self.b]
        self.a, self.b, self.share = self.a[hall], self.b[hall], columns[:, hall].tocsr()

    def walks(self, load, on, places, days):
        """(from * places + to, change): people walking. load, on: as in at_changes, by the place of `places`; days: busy_stay.Days."""
        n, eat = len(self.places), eating(np.tile(np.arange(CHANGES), on.shape[1]) / 2 + OPENS / 2)
        hall, library = (eat * sum(self.food.get(b, 0) for b in at) + (1 - eat) * sum(self.seats.get(b, 0) for b in at) for at in (HALL, ["TFDL"]))
        hall = hall / (hall + library)
        known = [i for i, b in enumerate(places) if b in self.places]
        here = np.zeros((len(on), n))
        here[:, [self.places.index(places[i]) for i in known]] = load[:, known]
        ended, starting = at_changes(here, on)
        straight = np.minimum(days.straight, np.minimum(ended.sum(0), starting.sum(0)))
        moves = to_class(ended, starting, straight)
        for who, here_, towards in ((ended, days.stay, True), (starting, days.was, False)):
            all_, away = who.sum(0), 1 - here_
            rest = who * (all_ - straight) / np.maximum(all_, 1)
            for place, part in (("@hall", here_ * hall), ("@library", here_ * (1 - hall)), ("@train", away * BY_TRAIN),
                                ("@car", away * BY_CAR), ("@home", away * (1 - BY_TRAIN - BY_CAR))):
                k = self.places.index(place)
                if towards:
                    moves[:, k] += rest * part
                else:
                    moves[k] += rest * part
        return moves.reshape(n * n, -1)

    def there(self, load, on, places, days):
        """(place, half hour): people in its classes, and eating or sitting there."""
        eat = eating((np.tile(np.arange(HALVES), on.shape[1]) + .5) / 2 + OPENS / 2)
        food, seats = (np.array([[at.get(b, 0)] for b in places]) for at in (self.food, self.seats))
        return load.T @ on.reshape(len(on), -1) + days.free * (eat * food + (1 - eat) * seats)

    def people(self, load, on, places, days):
        """((place, half hour) people there and walking through it, (piece of hall, half hour) people passing)."""
        walks, there = self.walks(load, on, places, days), self.there(load, on, places, days)
        inside = [i for i, b in enumerate(places) if b in self.through]
        there[inside] += in_half_hours(np.array([self.through[places[i]] @ walks for i in inside]))
        return there, in_half_hours(self.share.T @ walks)


def load():
    graph = graphs.load()
    return Ways(graph, data.classrooms(data.spaces(data.main_campus())))
