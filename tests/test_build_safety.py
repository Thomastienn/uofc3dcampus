import sys
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "scripts"))
from build_safety import door_findings, floors, how_many, level, line_places, plan_room, printed_rooms  # noqa: E402


@pytest.mark.parametrize("text, want", [
    ("Floors 1-15", list(range(1, 16))),
    ("First to Fourth Floors", [1, 2, 3, 4]),
    ("1,2,3,4,5 floor east", [1, 2, 3, 4, 5]),
    ("Corridor of floors 0, 1, 2, 3", [0, 1, 2, 3]),
    ("2nd (main) floor lobby between elevators 2 and 3", [2]),
    ("219 (Hallway link to ICT- 2nd floor)", [2]),
    ("Basement by west elevator", ["B"]),
    ("Main floor, beside elevator", []),
    ("P1, P2, P3 by elevator lobby", []),  # parkade levels, not the plans' penthouse P1
    ("+15 walkway", []),
])
def test_floors_a_line_states(text, want):
    assert floors(text) == want


def test_level_is_none_when_the_plan_has_two_basements_or_no_such_floor():
    assert level("B", ["01", "B1"]) == "B1" and level("B", ["01", "B1", "B2"]) is None
    assert level(1, ["01", "11"]) == "01" and level(2, ["1", "2"]) == "2" and level(0, ["01"]) is None


def test_printed_rooms():
    assert printed_rooms("3rd floor rooms 3323, 3318") == ["3323", "3318"]
    assert printed_rooms("Near room G 130") == ["G 130"] and printed_rooms("Near 3C51") == ["3C51"]
    assert printed_rooms("350z across room 388 (NE corner)") == ["350z"]
    for text in ("Floors 1-15", "+15 walkway", "South corridor- floors 4, 6", "7th floor lobby between elevators 1 and 2", "Opposite Science Theatres 068"):
        assert printed_rooms(text) == []


def test_room_labels_as_the_plans_write_them():
    labels = {"130": ["01"], "27": ["B1"], "272": ["02"], "272W": ["02"], "12": ["01", "02"]}
    assert plan_room("ENG", "G 130", "Near room G 130", labels) == ("130", "01")
    assert plan_room("SA", "027", "Opposite room 027", labels) == ("27", "B1")
    assert plan_room("MSC", "272", "Washroom 272", labels) == ("272W", "02")
    assert plan_room("MSC", "272", "Washroom by room 272", labels) == ("272", "02")
    assert plan_room("MSC", "12", "Room 12", labels) is None  # on two floors


def test_a_line_over_several_floors_is_one_place_a_floor():
    plans = {"CCIT": (["01", "02", "B1", "B2"], {}, "CCIT")}
    got = line_places("CCIT", "Corridor of floors 0, 1, 2", plans)
    assert [(lev, add) for lev, _, add, _ in got] == [(None, "floor 0"), ("01", "floor 1"), ("02", "floor 2")]
    assert got[0][3] and not got[1][3]


def test_doors_are_counted_by_building_and_a_blank_one_is_in_neither_number():
    day = 1709235658601  # 2024-02-29
    rows = [{"b": b, "Automatic": a, "In_Working_Order": works, "CreationDate": day} for b, a, works in (
        ("TI", "Yes", "Yes"), ("TI", "No", "No"), ("TI", None, None), (None, "Yes", "Yes"), ("SA", None, None), ("ES", "Yes", "No"), ("ES", "Yes", None))]
    got = door_findings(rows, lambda r: r["b"])
    assert list(got) == ["TI", "ES"] and got["TI"]["value"] == "1 of 2 surveyed" and got["TI"]["asOf"] == "2024-02" and "note" not in got["TI"]
    assert got["ES"]["value"] == "1 of 2 surveyed" and got["ES"]["note"] == "1 more did not work when surveyed."


def test_how_many():
    assert how_many("Washroom across from Room 180 (2 phones)") == 2 and how_many("Four locations on the 5th floor") == 4
    assert how_many("4 on main floor") == 4 and how_many("4th floor room 404") is None
