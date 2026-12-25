"""The graph of a floor traced from a scan, whose outlines overlap across the walls (its `walls` say where those are), and what was
read by eye off the plans (data/graph_manual.json)."""

import sys
from pathlib import Path

from test_build_graph import two_buildings

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "scripts"))
import nav_campus  # noqa: E402
from nav_building import build  # noqa: E402

HALL = ("Z", "corridor", 0, 0, 40, 2.1)
WALL = [[0, 2], [40, 2]]


def built(*spaces, **facts):
    """Graph of one floor. spaces: (label, kind, x0, y0, x1, y1); facts: `walls` and what is read by eye."""
    plan = {"id": "B/F01", "order": 1, **facts, "spaces": [{"id": f"B/F01/{s}", "label": s, "kind": k, "polygon": [[a, b], [c, b], [c, d], [a, d]]} for s, k, a, b, c, d in spaces]}
    return build("B", {"floors": [plan]}, {"floors": {"B/F01": {"mpp": 1.0, "origin": [0.0, 0.0], "y": 0.0}}}, [(0, 1)])[0]


def doors(g):
    """[(what a door joins, "hall" for a corridor, its place, guessed)]"""
    at, near = {n["id"]: n for n in g["nodes"]}, {}
    for e in g["edges"]:
        near.setdefault(e["from"], set()).add(e["to"]), near.setdefault(e["to"], set()).add(e["from"])
    return sorted(("-".join(sorted({"hall" if at[q]["kind"] == "corridor" else q.split("/")[-1] for q in near[n["id"]]})),
                   round(n["point"][0]), round(n["point"][1]), bool(n.get("guess"))) for n in g["nodes"] if n["kind"] == "door")


def test_a_traced_room_opens_at_the_gap_in_its_wall_only():
    room = ("101", "room", 0, 1.9, 20, 8)
    assert doors(built(HALL, room, walls=[[[0, 2], [11, 2]], [[12, 2], [40, 2]]])) == [("101-hall", 12, 2, False)]
    assert [guess for *_, guess in doors(built(HALL, room, walls=[WALL]))] == [True]


def test_two_halls_traced_over_the_thin_wall_between_them_stay_two():
    other = ("Y", "corridor", 0, 1.9, 40, 4)
    assert [guess for *_, guess in doors(built(HALL, other, walls=[WALL]))] == [True]  # no way between them drawn: one is guessed
    assert not doors(built(HALL, other, walls=[WALL], solid=[{"B/F01/Z", "B/F01/Y"}]))
    assert not doors(built(HALL, other))  # one floor


def test_a_traced_elevator_opens_on_halls_only():
    lift, room = ("1X", "elevator", 10, 1.9, 13, 4.9), ("101", "room", 12.9, 1.9, 20, 8)  # the lift is a square laid over the walls round it
    assert "101-1X" not in [who for who, *_ in doors(built(HALL, lift, room, walls=[[[13, 2], [20, 2]]]))]


def test_a_room_open_to_the_hall_on_two_sides_has_a_door_on_each():
    spaces = ("Z", "corridor", 0, 0, 40, 2), ("Y", "corridor", 0, 6, 40, 8), ("X", "corridor", 38, 2, 40, 6), ("101", "room", 10, 2, 20, 6)
    assert doors(built(*spaces)) == [("101-hall", 15, 2, False), ("101-hall", 15, 6, False)]


def test_a_door_read_by_eye_joins_the_room_it_names_and_is_not_made_twice():
    rooms = ("101", "room", 0, 2.3, 10, 8), ("102", "room", 10.3, 2.3, 20, 8)
    read = [{"space": "B/F01/101", "at": [5, 2.2]}, {"space": "B/F01/102", "to": "B/F01/101", "at": [10.1, 7]}]
    assert doors(built(HALL, *rooms, doors=read)) == [("101-102", 10, 7, False), ("101-hall", 5, 2, False)]
    read[0]["guess"] = True  # no source draws it
    assert doors(built(HALL, *rooms, doors=read)) == [("101-102", 10, 7, False), ("101-hall", 5, 2, True)]
    gap = [[[0, 2], [4, 2]], [[6, 2], [40, 2]]]
    assert len(doors(built(HALL, ("101", "room", 0, 1.9, 20, 8), walls=gap, doors=[{"space": "B/F01/101", "at": [5.5, 2]}]))) == 1


def test_a_stair_read_to_have_steps_between_its_doors_is_no_step_free_way():
    spaces = ("Z", "corridor", 0, 0, 40, 2), ("1Y", "stair", 10, 2, 14, 8), ("101", "room", 8, 8, 16, 12)
    flat = lambda **facts: {e["accessible"] for e in built(*spaces, **facts)["edges"] if "B/F01/1Y" in (e["from"], e["to"])}  # noqa: E731
    assert flat() == {True} and flat(steps={"B/F01/1Y"}) == {False}


def test_a_room_with_a_way_into_the_next_building_read_by_eye_gets_its_door_there_and_no_guessed_one(monkeypatch):
    apart = HALL, ("101", "room", 0, 2.3, 10, 8)
    assert [guess for *_, guess in doors(built(*apart))] == [True]
    assert doors(built(*apart, linked=[("B/F01/101", [5, 8])])) == [("101", 5, 8, False)]
    graphs, ways, walks = two_buildings()
    graphs["A"]["nodes"].append({"id": "A/F01/n2", "floorId": "A/F01", "point": [10, 1], "kind": "door"})
    ys = {"A/F01": 0.0, "B/F01": 1.0, "B/F02": 4.0}
    link = {"space": "A/F01/s0", "to": "B/F01", "way": [[10, 1], [13, 1]], "why": ""}
    for steps in (True, False):
        monkeypatch.setitem(nav_campus.MANUAL, "links", [{**link, "steps": steps}])
        g, *_ = nav_campus.campus(graphs, ys, ways, ys, lambda x, z: 0.0)
        way = [(e["from"], e["to"], e["kind"], e["meters"], e.get("rise"), e["accessible"]) for e in g["edges"] if "B/F01/j0" in (e["from"], e["to"])]
        assert way == [("A/F01/n2", "B/F01/j0", "building_link", 3.0, 1.0, not steps), ("B/F01/j0", "B/F01/n0", "walk", 1.0, None, True)]
