"""How a guessed stair is scored (scripts/check_stair_guess.py): python3 -m pytest tests/test_check_stair_guess.py"""
import pathlib
import sys

import pytest

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent.parent / "scripts"))
import check_stair_guess as c  # noqa: E402

LEFT = dict(x=0.75, z=3, ux=0, uz=1, w=1.5, d=3)
RIGHT = dict(x=2.25, z=3, ux=0, uz=-1, w=1.5, d=3)


def test_shared_ground():
    assert c.shared([LEFT, RIGHT], [RIGHT, LEFT]) == pytest.approx(1)
    assert c.shared([LEFT, RIGHT], [LEFT]) == pytest.approx(0.5)
    assert c.shared([LEFT], [dict(LEFT, z=4.5)]) == pytest.approx(1 / 3)


def test_the_other_flight_first_goes_up_the_same_way():
    a, b = c.swap([LEFT, RIGHT])
    assert (a["x"], a["uz"], b["x"], b["uz"]) == (2.25, 1, 0.75, -1)


def test_the_door_and_the_right_hand_tell_the_first_flight():
    s = dict(doors=[[2.5, 0]], doorsAbove=[])
    # x is east and z south, so up from z = 0 the right hand is at x = 0
    assert c.signs(s, [LEFT, RIGHT])[2:] == [1, -1]
    assert c.signs(s, c.swap([LEFT, RIGHT]))[2:] == [0, 1]
