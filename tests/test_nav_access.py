import sys
from pathlib import Path

from shapely.geometry import LineString

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "scripts"))
from nav_access import gates, levels, lock, public, routed, shut  # noqa: E402


def halls():
    """Floors B1 and F1, one above the other: corridor a-b-c, and d-e over a-b."""
    c = lambda i, f, x: {"id": i, "floorId": f, "kind": "corridor", "point": [x, 0]}  # noqa: E731
    w = lambda a, b: {"from": a, "to": b, "kind": "walk", "meters": 30}  # noqa: E731
    return {"nodes": [c("a", "B1", 0), c("b", "B1", 10), c("c", "B1", 40), c("d", "F1", 0), c("e", "F1", 10)],
            "edges": [w("a", "b"), w("b", "c"), w("d", "e")]}


def marks(graph, key="public"):
    return [e.get(key) for e in graph["edges"]]


def test_shut_reads_access_and_locked():
    assert shut({"access": "private"}) and shut({"access": "no"}) and shut({"locked": "yes"})
    assert not shut({"access": "permissive"}) and not shut({})


def test_lock_marks_staff_rooms_shut_entrances_and_all_exits_of_a_secured_building():
    g = {"nodes": [{"id": "c", "kind": "corridor", "point": [0, 0]}, {"id": "x1", "kind": "exit", "point": [1.5, 2]},
                   {"id": "x2", "kind": "exit", "point": [9, 9]}, {"id": "s0", "kind": "space", "point": [3, 3]}, {"id": "s1", "kind": "space", "point": [4, 4]}],
         "edges": [{"from": "c", "to": "x1"}, {"from": "c", "to": "x2"}, {"from": "c", "to": "s0"}, {"from": "s1", "to": "c"}]}
    plans = {"floors": [{"spaces": [{"id": "s0", "label": "117"}, {"id": "s1", "label": "12V"}]}]}
    assert lock(g, plans, False, {(1.5, 2)}) == 2 and marks(g, "locked") == [True, None, None, True]
    assert lock(g, plans, True, set()) == 3 and marks(g, "locked") == [True, True, None, True]
    assert lock(g, plans, False, set(), {"s0"}) == 2 and marks(g, "locked") == [True, True, True, True]


def test_through_a_locked_gate_is_one_locked_walk():
    g = halls()  # a-b-c
    gates(g["edges"], {"b", "e"})  # b is passed through, e ends the walk from d
    assert marks(g, "locked") == [None, True, None]


def test_levels_are_whole_and_default_to_0():
    assert levels({"level": "0;0.5"}) == {0} and levels({}) == {0} and levels({"level": "-1;1"}) == {-1, 1}
    assert levels({"level": "0.5"}) == set() and levels({"level": "G"}) == set()


def test_public_prefers_the_exit_floor_unless_another_fits_more_metres():
    g = halls()
    assert public(g, ["B1", "F1"], 1, {0: LineString([(0, 1), (10, 1)])}) == 30 and marks(g) == [None, None, True]  # stacked: exit floor wins
    g = halls()
    assert public(g, ["B1", "F1"], 1, {0: LineString([(0, 1), (40, 1)])}) == 60 and marks(g) == [True, True, None]
    assert public(halls(), ["B1", "F1"], 1, {0: LineString([(90, 90), (99, 99)])}) == 0


def test_routed_marks_the_floor_the_map_names_and_counts_no_edge_twice():
    g = halls()
    assert routed(g, {"B1": "B1", "F1": "01"}, {"01": LineString([(0, 4), (40, 4)])}) == 30 and marks(g) == [None, None, True]
    assert routed(g, {"B1": "B1", "F1": "01"}, {"01": LineString([(0, 4), (40, 4)])}) == 0


def test_routed_leaves_a_floor_with_too_little_corridor_on_the_line():
    g = halls()
    g["edges"] = [{"from": "a", "to": "b", "kind": "walk", "meters": 10}]
    assert routed(g, {"B1": "B1"}, {"B1": LineString([(0, 4), (40, 4)])}) == 0 and marks(g) == [None]
