import math
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "scripts"))
from nav_building import build  # noqa: E402


def built(*spaces):
    """Graph of one floor of rooms with walls 0.2 m thick between them. spaces: (label, kind, x0, y0, x1, y1), the label its id too."""
    f = {"id": "B/F01", "order": 1, "spaces": [{"id": s, "label": s, "kind": k, "polygon": [[a, b], [c, b], [c, d], [a, d]]} for s, k, a, b, c, d in spaces]}
    return build("B", {"floors": [f]}, {"floors": {"B/F01": {"mpp": 1.0, "origin": [0.0, 0.0], "y": 0.0}}}, [(0, 1)])[0]


def guesses(g):
    """{the spaces a guessed door joins, "hall" for the corridor: its place}"""
    at = {n["id"]: n for n in g["nodes"]}
    out = {}
    for n in g["nodes"]:
        if n["kind"] == "door" and n.get("guess"):
            ends = {v for e in g["edges"] if n["id"] in (e["from"], e["to"]) for v in (e["from"], e["to"])} - {n["id"]}
            out[frozenset(at[v].get("spaceId", "hall") for v in ends)] = tuple(n["point"])
    return out


HALL = ("Z", "corridor", 0, 0, 40, 2)


def test_a_room_beside_a_corridor_gets_one_door_to_it_near_a_corner():
    got = guesses(built(HALL, ("101", "room", 0, 2.2, 5, 8), ("102", "room", 5.2, 2.2, 10, 8)))
    assert set(got) == {frozenset({"hall", "101"}), frozenset({"hall", "102"})}  # and none between the two
    x, z = got[frozenset({"hall", "101"})]
    assert z == 2.2 and min(x, 5 - x) < 1.2


def test_a_room_off_the_corridor_opens_into_the_one_it_is_numbered_after():
    got = guesses(built(HALL, ("201", "room", 0, 2.2, 8, 8), ("202", "room", 8.2, 2.2, 16, 8), ("202A", "room", 4, 8.2, 12, 12)))
    assert set(got) == {frozenset({"hall", "201"}), frozenset({"hall", "202"}), frozenset({"202", "202A"})}


def test_no_way_through_a_shaft_or_washroom_when_there_is_another():
    got = guesses(built(HALL, ("301V", "room", 0, 2.2, 6, 5), ("302W", "room", 6.2, 2.2, 12, 5), ("303", "room", 12.2, 2.2, 13, 8), ("304", "room", 0, 5.2, 12, 8)))
    assert frozenset({"303", "304"}) in got and len(got) == 4


def test_rooms_joined_by_a_drawn_door_get_one_guess_together():
    got = guesses(built(HALL, ("401", "room", 0, 2.2, 5, 8), ("402", "room", 5, 2.2, 10, 8)))
    assert len(got) == 1


def test_a_guess_does_not_depend_on_where_the_plan_starts():
    rooms = (("101", "room", 0, 2.2, 5, 8), ("102", "room", 5.2, 2.2, 10, 8))
    first, again = guesses(built(HALL, *rooms)), guesses(built(HALL, *rooms[::-1]))
    assert first.keys() == again.keys() and all(math.dist(first[k], again[k]) < 0.01 for k in first)


def test_a_cut_off_room_gets_a_way_that_no_locked_room_is_on():
    # the plan draws 213's way in through the shaft 203V; 202 is walled off and touches 213 alone (CHG floor 2)
    got = guesses(built(HALL, ("203V", "room", 6, 2, 9, 4), ("213", "room", 6, 4, 9, 8), ("202", "room", 9.2, 5, 12, 8), ("100", "room", 0, 2.2, 5.8, 8)))
    assert set(got) == {frozenset({"202", "213"}), frozenset({"213", "100"}), frozenset({"100", "hall"})}


def test_a_room_only_a_locked_room_touches_is_reached_through_it():
    got = guesses(built(HALL, ("102V", "room", 6, 2.2, 9, 4), ("102", "room", 6, 4, 9, 8)))
    assert set(got) == {frozenset({"102V", "hall"})}


def test_a_cut_off_stair_opens_on_the_corridor_and_not_into_the_room_beside_it():
    got = guesses(built(HALL, ("101", "room", 0, 2.2, 5, 8), ("10Y", "stair", 5.2, 2.2, 8, 8)))
    assert set(got) == {frozenset({"101", "hall"}), frozenset({"10Y", "hall"})}
