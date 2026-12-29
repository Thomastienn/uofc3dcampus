import json
import sys
from pathlib import Path

import numpy as np
import pytest

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "scripts"))
from analysis_graph import BEHIND_A_CARD, BLOCKED, Graph, Trips, compare  # noqa: E402


def node(i, kind="corridor", floor="A/F01", **more):
    return {"id": i, "kind": kind, "floorId": floor, "point": [0, 0], **({"spaceId": i} if kind == "space" else {}), **more}


def edge(a, b, meters, kind="walk", accessible=True, **more):
    return {"from": a, "to": b, "kind": kind, "meters": meters, "accessible": accessible, **more}


# two buildings: A has two floors joined by stairs and an elevator, a room between two rooms, a card door, an alarmed exit and two others, x3 known to be public
PLAN = {
    "nodes": [node("A/r1", "space"), node("A/r2", "space"), node("A/r3", "space"), node("A/r4", "space"), node("A/up", "space", "A/F02"), node("A/h1"), node("A/h2"), node("A/h3"),
              node("A/s1", "stair"), node("A/s2", "stair", "A/F02"), node("A/e1", "elevator"), node("A/e2", "elevator", "A/F02"), node("A/h4", floor="A/F02"),
              node("A/x1", "exit"), node("A/x2", "exit", out="emergency"), node("A/x3", "exit", public=True), node("B/x", "exit", "B/F01"), node("B/h", floor="B/F01"), node("B/r", "space", "B/F01"),
              node("o1", "outdoor", "outdoor"), node("o2", "outdoor", "outdoor", osm={"kerb": "raised"}), node("o3", "outdoor", "outdoor")],
    "edges": [edge("A/r1", "A/h1", 2), edge("A/r2", "A/h2", 3), edge("A/r1", "A/r2", 1, room=True), edge("A/r3", "A/h3", 2, locked=True), edge("A/r4", "A/r3", 2, room=True),
              edge("A/h1", "A/h2", 40, public=True), edge("A/h2", "A/h3", 15), edge("A/h1", "A/h3", 24, public=True), edge("A/h1", "A/s1", 3), edge("A/s2", "A/h4", 3), edge("A/h2", "A/e1", 4), edge("A/e2", "A/h4", 4),
              edge("A/s1", "A/s2", 9, "stair", False, rise=4), edge("A/e1", "A/e2", 0, "elevator", rise=4), edge("A/h4", "A/up", 2), edge("A/h1", "A/x1", 2), edge("A/h3", "A/x2", 2), edge("A/h3", "A/x3", 2), edge("A/x3", "o2", 20),
              edge("A/x1", "o1", 5, rise=-1.2), edge("A/x2", "o3", 1), edge("o1", "o2", 60, way=1), edge("o1", "o2", 45, way=3), edge("o2", "o3", 30, way=1), edge("o1", "o3", 200, way=2), edge("o1", "o3", 9, way=1, closed="works"), edge("o3", "B/x", 4),
              edge("B/x", "B/h", 1, locked=True), edge("B/h", "B/r", 2)],
    "ways": {"1": {"highway": "footway"}, "2": {"highway": "path", "surface": "gravel"}, "3": {"highway": "service"}},
}
ROOMS = [n["id"] for n in PLAN["nodes"] if n["kind"] == "space"]


@pytest.fixture
def file(tmp_path):
    p = tmp_path / "A.json"
    p.write_text(json.dumps(PLAN))
    return p


def test_every_route_costs_what_it_does_in_the_app(file):
    pairs = [(a, b, s) for a in ROOMS for b in ROOMS for s in (False, True) if a != b]
    assert compare(Graph([PLAN]), pairs, [file]) == 0


def test_the_comparison_sees_a_price_that_differs(file):
    g = Graph([PLAN])
    g.base = [b * 1.5 + 3 for b in g.base]
    assert compare(g, [("A/r1", "B/r", False)], [file]) == 1


def cost(g, a, b, **kind):
    return g.matrix([g.index[a]], [g.index[b]], g.prices(**kind))[0, 0]


def test_a_card_door_costs_going_in_and_not_coming_out():
    g = Graph([PLAN])
    assert cost(g, "A/r1", "A/r3") > BEHIND_A_CARD > cost(g, "A/r3", "A/r1")


def test_indoors_has_no_way_between_buildings_joined_only_outside():
    g = Graph([PLAN])
    assert np.isinf(cost(g, "A/r1", "B/r", indoors=True)) and np.isfinite(cost(g, "A/r1", "A/up", indoors=True))


def test_step_free_takes_the_elevator_and_goes_round_a_kerb():
    g = Graph([PLAN])
    assert np.isfinite(cost(g, "A/r1", "A/up", step_free=True))
    assert 0 < cost(g, "B/r", "A/r2", step_free=True) - cost(g, "B/r", "A/r2") < BLOCKED


def test_a_trip_gives_its_nodes_and_the_minutes_of_its_metres_and_climbs():
    g = Graph([PLAN])
    trips = Trips(g, [g.index["A/r1"]], [g.index["A/r2"], g.index["A/up"]], g.prices())
    paths = [trips.path(0, k) for k in (0, 1)]
    assert [[g.nodes[v]["id"] for v in p] for p in paths] == [["A/r1", "A/r2"], ["A/r1", "A/h1", "A/s1", "A/s2", "A/h4", "A/up"]]
    # 10 m on the level and 4 m of stairs at 4.5 s a metre
    assert [trips.minutes(p) for p in paths] == pytest.approx([1 / 80, (2 + 3 + 9 + 3 + 2) / 80 + 18 / 60])
