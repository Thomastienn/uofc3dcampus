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


def test_the_term_on_now_is_shown_until_it_ends(tmp_path, monkeypatch):
    (tmp_path / "enrolment").mkdir()
    for term, start, end in (("2273", "2027-05-03", "2027-06-15"), ("2271", "2027-01-11", "2027-04-13")):
        meeting = {"days": "Mo", "start": "10:00", "end": "10:50", "from": start, "to": end}
        (tmp_path / "enrolment" / f"{term}.json").write_text(json.dumps({"sections": [{"meetings": [meeting]}]}))
    monkeypatch.setattr(b.data, "DATA", tmp_path)
    days = ("2026-12-26", "2027-04-13", "2027-04-14", "2027-07-01")
    assert [b.on_now(day)[0] for day in days] == ["2271", "2271", "2273", "2273"]


def test_pieces_of_hall_join_until_the_people_change():
    # 0 - 1 - 2 - 3 with a side hall 2 - 4 few use, and 3 - 5 half as busy
    ways = SimpleNamespace(a=np.array([0, 1, 2, 2, 3]), b=np.array([1, 2, 3, 4, 5]))
    halls = np.outer([200, 201, 199, 10, 100], np.ones(5 * walk.HALVES))
    found = b.lines(ways, halls)
    assert [[int(n) for n in nodes] for nodes, _ in found] == [[0, 1, 2, 3], [3, 5]]
    assert found[0][1][0] == pytest.approx(200)
