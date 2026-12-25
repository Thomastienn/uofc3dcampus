"""The lines people walk along in a corridor, and its doors on them (scripts/nav_lines.py)."""

import math
import sys
from collections import Counter
from pathlib import Path

import shapely
from shapely.geometry import LineString, Polygon
from test_build_graph import box, entry, space

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "scripts"))
import build_graph as bg  # noqa: E402
from nav_access import open_floor  # noqa: E402
from nav_axis import axis, mend  # noqa: E402
from nav_doors import openings, outlines, true_halls  # noqa: E402
from nav_lines import FOOT, FRONT, SEG, lay  # noqa: E402


def laid(part, doors, across=(), steps=None):
    """lay() of a corridor as build_floor calls it: (points, walks, cuts, how many walks end at each point)."""
    segs, tight = axis(part), part.buffer(0.05)
    shapely.prepare(tight)
    pts, walks, cuts = lay(part, segs + mend(part, segs), doors, tight, across, steps)
    return pts, walks, cuts, Counter(v for e in walks for v in e)


HALL = Polygon(box(0, 0, 30, 2))


def test_a_hall_is_one_straight_line_with_each_door_straight_across():
    doors = [(1.5, 0), (10, 0), (10.4, 2), (20, 2), (28.5, 0)]
    pts, walks, cuts, ways = laid(HALL, doors)
    assert pts[:5] == doors and cuts == [] and [ways[i] for i in range(5)] == [1] * 5
    assert {z for _, z in pts[5:]} == {1.0}  # its middle line
    foot = {i: next(pts[a if b == i else b] for a, b in walks if i in (a, b)) for i in range(5)}
    assert foot[1] == foot[2] and all(abs(foot[i][0] - doors[i][0]) < FOOT for i in foot)  # doors facing each other share a spot
    assert min(x for x, _ in pts) >= 1 and max(x for x, _ in pts) <= 29  # and the line ends at the last ones
    assert all(LineString([pts[a], pts[b]]).length <= SEG for a, b in walks)


def test_a_hall_that_goes_on_past_its_last_door_keeps_its_end():
    pts, *_ = laid(HALL, [(1.5, 0), (12, 0)])
    assert max(x for x, _ in pts) > 28


def test_a_door_across_a_corridor_is_on_its_line():
    pts, walks, _, ways = laid(HALL, [(15, 1.1), (3, 0), (27, 2)], across=[0])
    assert ways[0] == 2 and ways[1] == ways[2] == 1
    assert {i for e in walks if 0 in e for i in e} & {1, 2} == set()


def test_recesses_no_door_needs_get_no_line_and_a_door_in_one_does():
    part = HALL.union(Polygon(box(9, 2, 11, 5)))
    assert all(z <= 1.01 for _, z in laid(part, [(1.5, 0), (28.5, 0)])[0][2:])
    pts, walks, *_ = laid(part, [(1.5, 0), (28.5, 0), (11, 4.5)])
    assert all(part.buffer(0.05).contains(LineString([pts[a], pts[b]])) for a, b in walks)


def test_no_walk_across_open_floor_leads_through_a_door():
    """Three doors in a row on the wall of a wide hall: from the first to the last one walks past the middle one, not through it."""
    pts, walks, cuts, ways = laid(Polygon(box(0, 0, 30, 14)), [(5, 0), (15, 0), (25, 0), (15, 14)])
    assert cuts and all(math.dist(pts[min(e)], pts[max(e)]) < FRONT + 0.02 for e in cuts if min(e) < 4)  # to a door only from right in front of it
    assert [ways[i] for i in range(4)] == [1] * 4
    beside = {i: {v for e in walks + cuts if i in e for v in e} - {i} for i in range(4)}
    assert all(all(v >= 4 for v in beside[i]) for i in beside) and len(beside[1]) == 2


def test_the_way_from_a_door_goes_beside_steps_not_over_them():
    steps = shapely.union_all([LineString([(x / 10, 0.0), (x / 10, 1.6)]) for x in range(90, 121, 3)])
    pts, walks, *_ = laid(Polygon(box(0, 0, 30, 6)), [(8.7, 0), (25, 0)], steps=steps)
    way = next(LineString([pts[a], pts[b]]) for a, b in walks if 0 in (a, b))
    assert not way.intersects(steps)


def test_a_strip_traced_along_a_facade_is_no_hall():
    """The outline of a glass wall's frame, traced as a corridor 0.4 m wide: no number, no door onto it."""
    f = {"id": "B/F1", "spaces": [space("B/F1/c", "corridor", box(0, 0, 30, 2)), {**space("B/F1/s", "corridor", box(0, 8.3, 30, 8.7)), "label": None},
                                  {**space("B/F1/n", "corridor", box(30.3, 0, 34, 2)), "label": None}, space("B/F1/r", "room", box(0, 2, 30, 8))]}
    spaces, walk, parts = outlines(f, entry({"floors": [{**f, "order": 1}]})["floors"]["B/F1"])
    left = true_halls(spaces, parts, list(openings(spaces, walk)))
    assert len(parts) == 3 and sorted(round(p.bounds[0]) for p in left) == [0, 30]  # a hall beside another, a wall apart, stays


def test_a_walk_over_open_floor_is_public_between_places_the_public_walks():
    node = lambda i, kind="corridor": {"id": i, "kind": kind}  # noqa: E731
    walk = lambda a, b, **more: {"from": a, "to": b, "kind": "walk", **more}  # noqa: E731
    g = {"nodes": [node(i) for i in "abcf"] + [node("d", "door")],
         "edges": [walk("a", "b", public=True), walk("b", "d", public=True), walk("b", "c"), walk("a", "f", cut=True), walk("f", "d", cut=True), walk("a", "c", cut=True)]}
    open_floor(g)  # f is the spot in front of door d, c a hall the public does not walk
    assert [e.get("public") for e in g["edges"]] == [True, True, None, True, True, None]


def test_guessed_exits_are_at_the_ends_of_halls_not_at_every_recess():
    """A hall along the outer wall with a recess in it, and no door mapped: a guess at each end, none in the recess."""
    f = {"id": "B/F01", "order": 1, "spaces": [space("B/F01/c", "corridor", [[0, 0], [14, 0], [14, -2], [16, -2], [16, 0], [30, 0], [30, 2], [0, 2]]),
                                               space("B/F01/r", "room", box(0, 2, 30, 9))]}
    g, _ = bg.build("B", {"floors": [f]}, entry({"floors": [f]}))
    first, last = sorted(n["point"][0] for n in g["nodes"] if n["kind"] == "exit")
    assert first < 3 and last > 27
