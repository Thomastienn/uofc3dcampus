"""The busy estimate's own arithmetic, on made-up classes: python3 -m pytest tests/test_build_busy.py"""
import json
import sys
from pathlib import Path
from types import SimpleNamespace

import numpy as np
import pytest

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "scripts"))
import build_busy as b  # noqa: E402
import busy_check as check  # noqa: E402
import busy_place as place  # noqa: E402
import busy_stay as stay  # noqa: E402
import busy_walk as walk  # noqa: E402

USUAL = place.common([20, 30, 30, 60, 100, 250, 250])


def chances(past, capacity, lab=False, exact=True):
    """The odds of building 0 (rooms of 30 and 40 seats), 1 (one of 250) and 2 (no listed room)."""
    return place.chances(np.array([past], float), np.array([capacity]), np.array([exact]), np.array([lab]), np.array([0, 0, 1]), np.array([30, 40, 250]), USUAL)[0]


def test_a_class_size_moves_the_odds_to_the_building_with_such_a_room():
    big, small = chances([.5, .5, 0], 250), chances([.5, .5, 0], 30)
    assert big.sum() == pytest.approx(1) and small.sum() == pytest.approx(1)
    assert big[1] > .9 and small[0] > .8


def test_a_size_worked_out_from_the_students_is_no_sign_of_one_room():
    assert .5 < chances([.5, .5, 0], 250, exact=False)[1] <= chances([.5, .5, 0], 250)[1]


def test_a_lab_keeps_its_past_and_a_course_with_none_gets_the_campus():
    assert chances([.2, .8, 0], 250, lab=True).tolist() == [.2, .8, 0]
    assert chances([0, 0, 0], 30)[0] > .8


def test_a_class_is_on_in_every_half_hour_it_touches():
    on = check.meets([(1, 9 * 60 + 30, 10 * 60 + 45)])  # Tuesday 9:30 to 10:45
    assert np.argwhere(on).tolist() == [[1, 3], [1, 4], [1, 5]]


def test_walkers_come_in_the_rush_and_a_third_as_many_after():
    changes = np.zeros((1, walk.CHANGES))
    changes[0, 6] = 60  # at 11:00, none at 10:30 or 11:30
    people = walk.in_half_hours(changes)[0]
    assert people[5] == pytest.approx(60 * .75 + 20 * .25 + 20 * .5)  # 10:30 to 11:00
    assert people[6] == pytest.approx(60 * .25 + 20 * .75 + 20 * .5)
    assert people[4] == pytest.approx(20 * .75 + 20 * .25) and people[3] == 0
    assert people.argmax() == 5


def meeting(*times):
    """The classes of one Monday, each a course of its own, with 100 students."""
    on = np.array([check.meets([(0, a, z)]) for a, z in times])
    return [((i,), "LEC") for i in range(len(on))], on, np.full(len(on), 100.)


def test_students_between_two_classes_are_on_campus_and_those_with_none_between_go_straight():
    d = stay.days(*meeting((10 * 60, 10 * 60 + 50), (12 * 60, 12 * 60 + 50)))  # a gap of 11:00 to 12:00
    after = stay.LINGER * 100
    assert d.free[6:8] == pytest.approx([stay.GAP * 100] * 2) and d.free[10] == pytest.approx(after) and d.free[11] == pytest.approx(after * stay.ON)
    assert d.free[2:4] == pytest.approx([stay.EARLY * 100 * stay.BEFORE, stay.EARLY * 100]) and d.free[4] == 0 and not d.free[28:].any()
    assert not d.straight.any() and d.stay[6] == pytest.approx(stay.GAP) and d.stay[10] == pytest.approx(stay.LINGER)
    d = stay.days(*meeting((10 * 60, 10 * 60 + 50), (11 * 60, 11 * 60 + 50)))
    assert d.straight[6] == pytest.approx(100) and d.free[4:8].tolist() == [0] * 4


def test_nobody_takes_two_classes_at_once_nor_two_sections_of_a_course():
    _, on, students = meeting((600, 650), (600, 650), (660, 710))
    who = stay.weeks([("A", "LEC"), ("B", "LEC"), ("B", "LEC")], on, students)[:, 0]
    assert {tuple(sorted({*w} - {0})) for w in who} == {(1, 3), (2,)}


def test_more_of_them_eat_at_noon_and_most_where_most_food_is():
    assert stay.eating(12.5) > 1.4 * max(stay.eating(10), stay.eating(15))
    food, seats = stay.spots()
    assert sum(food.values()) == pytest.approx(1) and sum(seats.values()) == pytest.approx(1)
    assert food["MSC"] + food["MH"] > .5 and "TFDL" in seats


def walked(food, seats):
    """One Monday class of 100 in building A from 10:00 to 10:50, and one there from 12:00: ((place, half hour) people there, Ways, its arguments)."""
    ways = object.__new__(walk.Ways)
    ways.places, ways.food, ways.seats = ["@car", "@hall", "@home", "@library", "@train", "A"], food, seats
    courses, on, students = meeting((600, 650), (720, 770))
    args = np.array([[100., 0, 0]] * 2), on, ["A", "MSC", "TFDL"], stay.days(courses, on, students)
    return ways.there(*args), ways, args


def test_those_between_classes_are_where_food_is_sold_and_where_the_seats_are():
    there, *_ = walked({"MSC": 1}, {"TFDL": 1})
    free, eat = stay.GAP * 100, stay.eating(11.25)
    assert there[0, 4:6].tolist() == [100, 100] and there[0, 6] == 0
    assert there[1:, 6] == pytest.approx([free * eat, free * (1 - eat)])


def test_who_stays_walks_to_the_hall_or_the_library_and_the_rest_leave():
    _, ways, args = walked({"MSC": 1}, {"TFDL": 1})
    left = ways.walks(*args).reshape(6, 6, -1)[ways.places.index("A"), :, 6]  # at 11:00, when the first class is over
    to = dict(zip(ways.places, left))
    assert left.sum() == pytest.approx(100) and to["@hall"] + to["@library"] == pytest.approx(stay.GAP * 100)
    assert to["@hall"] == pytest.approx(stay.GAP * 100 * stay.eating(11)) and to["@train"] == pytest.approx((1 - stay.GAP) * 100 * walk.BY_TRAIN)


def test_a_building_few_classes_meet_in_says_no_odds():
    held = {str(t): t - 10 for t in range(30, 100, 10)}
    share = np.full(5 * walk.HALVES, .85)
    assert b.said(share, held, True) == ["7" * walk.HALVES] * 5 and b.said(share, held, False) == ["0" * walk.HALVES] * 5


def test_levels_are_thirds_of_a_places_own_busiest():
    week = np.tile(np.r_[np.linspace(0, 90, 20), np.zeros(8)], 5)
    level = check.level(week)
    assert level[0] == 0 and level[19] == 2 and level[10] == 1 and level[25] == 0
    assert (check.level(week * 7) == level).all()
    digits = b.ninths(week)
    assert len(digits) == 5 and [min(int(d) // 3, 2) for day in digits for d in day] == level.tolist()


def test_weeks_are_a_share_of_the_term():
    meeting = lambda days, start, a, z: {"days": days, "start": start, "end": "10:50", "from": a, "to": z}
    whole = {"meetings": [meeting("MoWeFr", "10:00", "2027-01-11", "2027-04-11")]}
    one_week = {"meetings": [meeting("Tu", "09:00", "2027-02-01", "2027-02-07"), {"time": "TBA"}]}
    rows, first, last = b.rows([whole, whole, one_week])
    assert (first, last) == ("2027-01-11", "2027-04-11")
    assert rows[0][1:] == ([(0, 600, 650), (2, 600, 650), (4, 600, 650)], 1)
    assert rows[2][1] == [(1, 540, 650)] and rows[2][2] == pytest.approx(1 / 13)


def test_a_term_ahead_waits_until_half_its_seats_are_taken():
    seats = lambda *of: [{"enrolled": n, "capacity": c} for n, c in of]
    few, half, unknown = seats((10, 100), (30, 60)), seats((70, 100), (10, 60), (None, 500), (90, None)), seats((None, 30), (5, None))
    ready = lambda sections, today="2027-03-02": b.ready("2027-05-03", sections, today)
    assert [ready(s) for s in (few, half, unknown, [])] == [False, True, False, False]
    assert ready(few, "2027-05-03")  # it has started


def test_each_term_on_now_or_ahead_has_a_file(tmp_path, monkeypatch):
    def term(id, first, last, taken, late=None):
        meetings = [{"start": "10:00", "from": first, "to": last}]
        sections = [{"enrolled": taken, "capacity": 100, "meetings": meetings}] * 2 + [{"enrolled": 1, "capacity": 1, "meetings": [{"from": first, "to": late or last}]}]
        for folder in ("sections", "enrolment"):
            (tmp_path / folder).mkdir(exist_ok=True)
            (tmp_path / folder / f"{id}.json").write_text(json.dumps({"term": id, "termName": id, "fetchedAt": "", "sections": sections}))
    term("2267", "2026-09-08", "2026-12-08", 90)
    term("2271", "2027-01-11", "2027-04-13", 90, late="2027-05-21")
    term("2273", "2027-05-03", "2027-06-15", 60)
    term("2275", "2027-06-28", "2027-08-10", 20)
    term("2277", "2027-09-07", "2027-12-08", 80)
    (tmp_path / "enrolment/2277.json").unlink()
    monkeypatch.setattr(b.data, "DATA", tmp_path)
    assert b.shown("2027-03-02") == ["2271", "2273"]
    assert b.shown("2027-05-21") == ["2271", "2273"]  # its last few classes
    assert b.shown("2027-06-28") == ["2275"]


def test_pieces_of_hall_join_until_the_people_change():
    # 0 - 1 - 2 - 3 with a side hall 2 - 4 few use, and 3 - 5 half as busy
    ways = SimpleNamespace(a=np.array([0, 1, 2, 2, 3]), b=np.array([1, 2, 3, 4, 5]))
    halls = np.outer([200, 201, 199, 10, 100], np.ones(5 * walk.HALVES))
    found = b.lines(ways, halls)
    assert [[int(n) for n in nodes] for nodes, _ in found] == [[0, 1, 2, 3], [3, 5]]
    assert found[0][1][0] == pytest.approx(200)


def test_a_term_too_small_to_judge_any_building_has_no_levels():
    assert check.level(np.zeros((0, 5 * walk.HALVES))).shape == (0, 5 * walk.HALVES)
