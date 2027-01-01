"""The doors of stairs and elevators (scripts/nav_shafts.py, nav_building.build_floor)."""

import math
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "scripts"))
from nav_building import build  # noqa: E402
from nav_shafts import usual_doors  # noqa: E402

HALL = ("Z", "corridor", 0, 0, 40, 2)
OPEN, SHUT = ("1Y", "stair", 10, 2, 14, 8), ("1Y", "stair", 10, 2.3, 14, 8)  # drawn open to the hall, and with a wall between
OTHER = ("2Y", "stair", 30, 2, 34, 8)


def storeys(*floors, entrance=(0, 1), **facts):
    """Graph of a building, its floors bottom up, each a list of (label, kind, x0, y0, x1, y1). facts: what was read by eye of the lowest."""
    plans = [{"id": f"B/F0{k}", "order": k, "spaces": [{"id": f"B/F0{k}/{s}", "label": s, "kind": t, "polygon": [[a, b], [c, b], [c, d], [a, d]]} for s, t, a, b, c, d in spaces]}
             for k, spaces in enumerate(floors, 1)]
    plans[0] |= facts
    return build("B", {"floors": plans}, {"floors": {f["id"]: {"mpp": 1.0, "origin": [0.0, 0.0], "y": 4.0 * (f["order"] - 1)} for f in plans}}, [entrance])[0]


def ways(g, label, floor="B/F01"):
    """The doors of a space: [(x, z, guessed, what it leads to: a label or "hall")]."""
    at = {n["id"]: n for n in g["nodes"]}
    near = {}
    for e in g["edges"]:
        near.setdefault(e["from"], set()).add(e["to"]), near.setdefault(e["to"], set()).add(e["from"])
    return [(*n["point"], bool(n.get("guess")), "hall" if at[q]["kind"] == "corridor" else q.split("/")[-1])
            for d in near.get(f"{floor}/{label}", ()) for n in [at[d]] if n["kind"] == "door" for q in near[d] if q != f"{floor}/{label}"]


def test_the_usual_place_of_a_door_is_where_two_other_floors_have_one_of_that_kind():
    hall, room = ("stair", True), ("stair", False)
    doors = [("F1", hall, (9, 0)), ("F2", hall, (5, 0)), ("F2", hall, (5.2, 0)), ("F3", hall, (9, 0)), ("F4", hall, (9.5, 0)), ("F5", room, (20, 0)), ("F6", hall, (20, 0))]
    assert usual_doors("F1", doors) == [(hall, (9, 0)), (hall, (9.5, 0))]


def test_a_stair_drawn_with_no_door_has_it_where_the_other_floors_do():
    (x, z, guess, to), = ways(storeys([HALL, SHUT, OTHER], [HALL, OPEN, OTHER], [HALL, OPEN, OTHER]), "1Y")
    assert guess and to == "hall" and math.dist((x, z), (12, 2.3)) < 0.5


def test_a_stair_no_two_floors_show_a_door_of_passes_the_floor_by():
    assert not ways(storeys([HALL, SHUT, OTHER], [HALL, OPEN, OTHER]), "1Y")


def test_the_usual_door_onto_a_hall_is_none_where_this_floor_has_a_room():
    room = ("101", "room", 8, 0, 16, 2)
    halls = [("Z", "corridor", 16, 0, 40, 2), room]
    assert not ways(storeys([*halls, SHUT, OTHER], [HALL, OPEN, OTHER], [HALL, OPEN, OTHER]), "1Y")


def test_a_floor_none_of_whose_stairs_has_a_door_gets_one():
    (*_, guess, to), = ways(storeys([HALL, SHUT], [HALL, OPEN]), "1Y")
    assert guess and to == "hall"


def test_a_stair_read_to_have_no_door_gets_none_and_an_entrance_on_it_leads_up_only():
    g = storeys([HALL, SHUT], [HALL, OPEN], [HALL, OPEN], entrance=(12, 8), doors=[{"space": "B/F01/1Y", "at": None}])
    assert not ways(g, "1Y")
    exit_ = next(n["id"] for n in g["nodes"] if n["kind"] == "exit")
    assert [{e["from"], e["to"]} - {exit_} for e in g["edges"] if exit_ in (e["from"], e["to"])] == [{"B/F01/1Y"}]


def test_an_elevator_drawn_shut_opens_on_each_hall_beside_it_in_the_middle_of_its_wall():
    lift = ("1X", "elevator", 10, 2.3, 12, 4.3)
    got = ways(storeys([HALL, ("Y", "corridor", 0, 4.6, 40, 6.6), ("X", "corridor", 40, 0, 42, 6.6), lift], [HALL, lift]), "1X")
    assert sorted((round(x), round(z), guess, to) for x, z, guess, to in got) == [(11, 2, True, "hall")]
    got = ways(storeys([HALL, ("Y", "corridor", 0, 4.6, 40, 6.6), lift], [HALL, lift]), "1X")
    assert sorted((round(x), round(z), guess, to) for x, z, guess, to in got) == [(11, 2, True, "hall"), (11, 4, True, "hall")]


def test_a_closet_on_a_stair_that_passes_the_floor_by_is_left_to_it():
    g = storeys([HALL, SHUT, OTHER, ("1V", "room", 14, 2.3, 16, 8)], [HALL, OPEN, OTHER])
    assert [to for *_, to in ways(g, "1V")] == ["1Y"]


def test_two_stairs_of_one_number_read_to_be_apart_are_not_one():
    below, above = ("01Y", "stair", 10, 2, 14, 8), ("101Y", "stair", 15.5, 2, 19, 8)
    rides = lambda **facts: [{e["from"], e["to"]} for e in storeys([HALL, below, OTHER], [HALL, above, OTHER], **facts)["edges"] if e["kind"] == "stair"]  # noqa: E731
    pair = {"B/F01/01Y", "B/F02/101Y"}
    assert pair in rides()
    assert rides(solid=[pair]) == [{"B/F01/2Y", "B/F02/2Y"}]


def test_a_stair_read_to_be_shut_off_from_a_hall_has_no_door_the_plan_draws_to_it():
    drawn = lambda **facts: [w for w in ways(storeys([HALL, OPEN, OTHER], **facts), "1Y") if not w[2]]  # noqa: E731
    assert drawn() and not drawn(solid=[{"B/F01/1Y", "B/F01/Z"}])
