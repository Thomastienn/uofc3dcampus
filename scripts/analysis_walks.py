"""Walks between the listed classrooms, for build_analysis.py: how far each building is from the others, whether the way can stay
indoors, how much of a building a step-free route reaches, and the spots most walks cross. Each pair of rooms in two buildings
counts as its seats multiplied, so a walk to a large theatre counts more; for the spots, as the students the timetable sends that way.
"""
from collections import Counter, defaultdict

import numpy as np
from scipy.sparse import csr_matrix
from scipy.sparse.csgraph import connected_components
from shapely import STRtree
from shapely.geometry import LineString, Point, Polygon, box

from analysis_data import finding, minute, read
from analysis_graph import BEHIND_A_CARD, BLOCKED, Trips
from build_layout import EARTH_R, LAT0, LON0, to_world
from busy_check import PASSING

GAP = 10  # minutes
SPOTS, APART = 12, 60  # this many of the busiest spots, metres apart
# traced from drawings with few elevator shafts: step-free is said only where the Classroom Search Tool confirms every classroom
TRACED = {"MT", "MTH", "ENE", "PP"}


def by_timetable(weight, building, places, moves):
    """(from, to), of the rooms: the students who go from a class in one to a class in the other. moves: the same, of the buildings
    in `places`; the rooms of two buildings share them by weight."""
    codes, b = np.unique(building, return_inverse=True)
    seated, at = np.zeros((len(codes), len(codes))), [places.index(c) for c in codes]
    np.add.at(seated, (b[:, None], b[None]), weight)
    return weight * (moves[np.ix_(at, at)] / np.maximum(seated, 1))[b[:, None], b[None]]


class Walks:
    """Every classroom to every other in another building, on Best: its minutes, whether it can stay
    indoors, and the share of the students who go from class to class that crosses each node. places, moves: as in by_timetable."""

    def __init__(self, graph, teaching, places, moves):
        self.rooms = [c for c in teaching if c["id"] in graph.index]
        at = [graph.index[c["id"]] for c in self.rooms]
        trips = Trips(graph, at, at, graph.prices())
        seats, self.building = np.array([c["seats"] for c in self.rooms], float), np.array([c["building"] for c in self.rooms])
        self.weight = np.outer(seats, seats) * (self.building[:, None] != self.building[None])
        self.weight[trips.cost >= BEHIND_A_CARD] = 0  # behind a card door, or no way at all
        people = by_timetable(self.weight, self.building, places, moves)
        self.minutes, self.crossed = np.full(self.weight.shape, np.nan), np.zeros(graph.n)
        for s, t in np.argwhere(self.weight):
            path = trips.path(s, t)
            self.minutes[s, t] = trips.minutes(path)
            self.crossed[path] += people[s, t]
        self.people = people.sum()
        self.crossed /= max(self.people, 1)
        self.indoors = graph.matrix(at, at, graph.prices(indoors=True)) < BEHIND_A_CARD

    def share(self, where, rows=slice(None)):
        """Share of the walks (weighed by seats) from these rooms for which `where` holds."""
        w = self.weight[rows]
        return (w * where[rows]).sum() / w.sum()


def step_free(graph, rooms, teaching, hub):
    """From a spot outdoors: ({building: (rooms reached, rooms)}, {building: [(the tool says yes, we do), ...]}, {building we
    cannot tell of: why})."""
    ids = [r for r in rooms if r["kind"] in ("room", "washroom", "unknown") and r["id"] in graph.index]
    best, wheels = (graph.matrix([hub], [graph.index[r["id"]] for r in ids], graph.prices(s))[0] for s in (False, True))
    known = np.isfinite(best)
    ok = np.zeros(len(ids), bool)
    ok[known] = wheels[known] - best[known] < BLOCKED
    reach, floors, says, told = defaultdict(lambda: [0, 0]), defaultdict(list), {c["id"]: tool_says(c["access"]) for c in teaching}, defaultdict(list)
    for r, k, o in zip(ids, known, ok):
        reach[r["building"]][0] += int(o)
        reach[r["building"]][1] += int(k)
        if k:
            floors[r["floor"]].append(bool(o))
        if says.get(r["id"]) is not None:
            told[r["building"]].append((says[r["id"]], bool(o)))
    lifts = set(graph.floor[graph.node_kind == "elevator"])
    untold = {b: "Its floor plan does not show enough of its elevators to tell." for b in TRACED if not told[b] or any(t != o for t, o in told[b])}
    for f, got in floors.items():
        b = f.split("/")[0]
        # a floor with an elevator that no step-free way reaches, and no classroom to say otherwise: a link is missing, not the way
        if f in lifts and len(got) >= 5 and not any(got) and not told[b]:
            untold[b] = "Our walking map does not join all its elevators, so we cannot tell."
    return reach, told, untold


def tool_says(access):
    """Whether the Classroom Search Tool says a wheelchair gets in; None where it does not say. "No elevator" with access inside is
    no answer: ground-floor rooms are listed so too, and they need none."""
    inside = [(access.get(f"wheelchairAccessTo{x}") or "").lower() for x in ("Front", "Back")]
    if access.get("elevatorAccess") is None or not any(inside):
        return None
    if all(x.startswith("no") for x in inside):
        return False
    return None if access["elevatorAccess"] == "No" else True


def busiest(graph, crossed):
    """The spots most walks cross, busiest first and APART metres apart: [(node, share)]."""
    picked = []
    for v in np.argsort(-crossed, kind="stable"):
        if all(np.hypot(*(graph.point[v] - graph.point[u])) >= APART for u, _ in picked):
            picked.append((int(v), crossed[v]))
            if len(picked) == SPOTS:
                return picked
    return picked


def lat_lon(point):
    """World metres to latitude and longitude: build_layout.to_world the other way."""
    x, z = point
    return [round(LAT0 - np.degrees(z / EARTH_R), 6), round(LON0 + np.degrees(x / (EARTH_R * np.cos(np.radians(LAT0)))), 6)]


def spots(graph, picked, people, shapes, names):
    """Spots for the findings file, those enough of the `people` walking in a week pass; `shapes`: building -> shapely polygon in world metres."""
    out = []
    for rank, (v, share) in enumerate(((v, share) for v, share in picked if share * people >= PASSING), 1):
        outside = graph.floor[v] == "outdoor"
        near = sorted((round(p.distance(Point(graph.point[v])), 1), b) for b, p in shapes.items() if b in names)[:2]
        level = "" if outside else graph.floor[v].split("/")[1].removeprefix("F")
        b = str(graph.building[v])
        spot = {"id": f"busy-{rank:02d}", "kind": "busy-spot", "at": lat_lon(graph.point[v]),
                "name": f"Outside, between {names[near[0][1]]} and {names[near[1][1]]}" if outside else f"{names[b]}, floor {level}",
                "findings": [finding("walks-share", "Walks between classes that pass here", round(100 * share, 1), "guess", ["plans", "osm", "classrooms", "search", "past-rooms"],
                                     unit="%", method="busy", note="From class times and sizes. Nobody counts people here.")]}
        out.append(spot if outside else {**spot, "building": b, "floor": str(graph.floor[v])})
    return out


def findings(walks, reach, told, untold):
    """{building: findings}, with the whole campus under "campus"."""
    out, on = defaultdict(list), ["plans", "osm", "classrooms"]
    codes = sorted({str(b) for b, row in zip(walks.building, walks.weight) if row.any()})
    pair = {(a, b): np.nanmedian(walks.minutes[np.ix_(walks.building == a, walks.building == b)]) for a in codes for b in codes if a != b}
    for a in codes:
        rows, put = walks.building == a, out[a].append
        w = walks.weight[rows]
        put(finding("walk-mean", "Average walk to classrooms elsewhere", round(np.nansum(walks.minutes[rows] * w) / w.sum(), 1), "guess", on,
                    unit="min", method="walk", note="Counted by seats, not people."))
        far = sorted((b for b in codes if b != a and pair[a, b] > GAP), key=lambda b: (-pair[a, b], b))
        put(finding("too-far", f"More than {GAP} minutes' walk away", ", ".join(f"{b} {np.ceil(pair[a, b]):.0f} min" for b in far) or "No building with classrooms", "guess", on, method="gap"))
        put(finding("indoor-share", "Walks to classrooms elsewhere that can stay indoors", round(100 * walks.share(walks.indoors, rows)), "guess", on,
                    unit="%", method="indoors", note="Counted by seats, not people."))
    for b, (ok, n) in sorted(reach.items()):
        sources = ["plans", "osm"]
        if b in untold:
            out[b].append(finding("step-free", "Rooms a step-free way reaches", None, "unknown", sources, note=untold[b]))
        elif n >= 5:
            shut = sum(says is False for says, _ in told[b])
            note = "It has no listed classroom to check this against." if not told[b] else \
                f"The university lists {shut} classroom{'s' if shut > 1 else ''} here with no wheelchair access inside." if shut else None
            out[b].append(finding("step-free", "Rooms a step-free way reaches", round(100 * ok / n), "guess", [*sources, "classrooms"] if shut else sources,
                                  unit="%", method="step-free", **({"note": note} if note else {})))
    long = Counter({(a, b): m for (a, b), m in pair.items() if a < b and max(m, pair[b, a]) > GAP})
    out["campus"] = [
        finding("walk-mean", "Average walk between classrooms in two buildings", round(np.nansum(walks.minutes * walks.weight) / walks.weight.sum(), 1), "guess", on,
                unit="min", method="walk", note="Counted by seats, not people."),
        finding("over-gap", f"Walks between classrooms longer than {GAP} minutes", round(100 * walks.share(np.nan_to_num(walks.minutes) > GAP), 1), "guess", on,
                unit="%", method="gap", note=f"{len(long)} of {len(pair) // 2} pairs of buildings are that far apart."),
        finding("indoor-share", "Walks between classrooms that can stay indoors", round(100 * walks.share(walks.indoors)), "guess", on,
                unit="%", method="indoors", note="Counted by seats, not people."),
        finding("step-free", "Rooms a step-free way reaches", round(100 * sum(o for b, (o, _) in reach.items() if b not in untold) / sum(n for b, (_, n) in reach.items() if b not in untold)),
                "guess", ["plans", "osm"], unit="%", method="step-free", note=f"Without {', '.join(sorted(untold))}, where we cannot tell."),
    ]
    return out


def gaps(sections):
    """Share of classes after which the next common start comes within GAP minutes, from the timetable alone."""
    ends, starts = Counter(), Counter()
    for s in sections:
        for m in s["meetings"] if s["component"] != "LAB" else []:
            for d in ("Mo", "Tu", "We", "Th", "Fr"):
                if m.get("start") and d in m["days"]:
                    ends[d, minute(m["end"])] += 1
                    starts[d, minute(m["start"])] += 1
    after = Counter()
    for (d, end), n in ends.items():
        wait = min((t - end for (day, t), k in starts.items() if day == d and t >= end and k >= 10), default=None)
        if wait is not None and wait <= 30:
            after[wait] += n
    return after


def outlines():
    return {b: Polygon(to_world(v["ring"])).buffer(0) for b, v in read("osm.json")["buildings"].items()}


def footprints():
    """The outlines, and for the Craigie Hall blocks, which OpenStreetMap draws as one, the box round each block's plan."""
    boxes = {b: box(*np.subtract(v["center"], np.divide(v["size"], 2)), *np.add(v["center"], np.divide(v["size"], 2))) for b, v in read("layout.json")["buildings"].items() if v.get("center")}
    return boxes | outlines()


def indoor_check(walks, near=6, inside=5):
    """The pairs of these buildings the university's Indoor Building Routes map joins by its printed lines, and those with no indoor way here:
    (pairs, [missing pair, ...]). Lines within `near` metres are one way; a building is on it when `inside` metres of line are in it."""
    lines = [LineString(r["line"]) for r in read("ref/indoor_routes.json")["routes"] if len(r["line"]) > 1]
    tree = STRtree(lines)
    pairs = tree.query(lines, predicate="dwithin", distance=near)
    _, group = connected_components(csr_matrix((np.ones(len(pairs[0])), pairs), shape=(len(lines),) * 2), directed=False)
    codes = sorted({str(b) for b, row in zip(walks.building, walks.weight) if row.any()})
    shapes, joined = footprints(), set()
    for g in set(group):
        ways = [line for line, k in zip(lines, group) if k == g]
        on = [b for b in codes if any(shapes[b].intersection(w).length > inside for w in ways)]
        joined |= {(a, b) for a in on for b in on if a < b}
    ours = {(a, b) for a, b in joined if walks.indoors[np.ix_(walks.building == a, walks.building == b)].any()}
    return len(joined), sorted(joined - ours)
