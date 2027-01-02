import json
import sys
from pathlib import Path

import numpy as np
from shapely.geometry import box

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "scripts"))
import fetch_terrain as ft  # noqa: E402


def test_pads_nearest_footprint_wins_and_low_ground_keeps():
    # one lattice row (z 0) every LAT m from x -16 to 24; footprint A (base 5) over x 0..4, B (base 1) over x 6..10
    assert (ft.LAT, ft.FLAT, ft.RAMP) == (2, 4.0, 8.0)
    lat = np.zeros((1, 21))
    near = {"A": box(0, -1, 4, 1), "B": box(6, -1, 10, 1)}
    out = ft.pads(lat, -16, 0, near, {"A": 5.0, "B": 1.0}, set())
    # flat to FLAT m, then back to the ground over RAMP m; A's side within B's apron: A, not B's lower base
    assert out[0].tolist() == [0, 0, 0, 1.25, 2.5, 3.75, 5, 5, 5, 5, 5, 1, 1, 1, 1, 1, 0.75, 0.5, 0.25, 0, 0]
    # B measured, the ground at it a storey down: kept, and A does not claim B's side either
    lat[0, 11:] = -3.0
    out = ft.pads(lat, -16, 0, near, {"A": 5.0, "B": 1.0}, {"B"})
    assert out[0].tolist() == [0, 0, 0, 1.25, 2.5, 3.75, 5, 5, 5, 5, 5] + [-3] * 10


def test_a_step_between_two_walls_is_evened_out_and_the_ground_at_the_walls_stays():
    # A (base 2) over x 0..4 and B (base 0) over x 24..28, flat ground at 1: the pads meet at x 14 in a step
    lat = np.ones((15, 15))
    near = {"A": box(0, 0, 4, 28), "B": box(24, 0, 28, 28)}
    pads = ft.pads(lat, 0, 0, near, {"A": 2.0, "B": 0.0}, set())
    pads[7, 7] = 3.0  # and a spike
    out = ft.evened(pads, lat, 0, 0, near, np.zeros(lat.shape, bool))
    assert np.abs(np.diff(out[7])).max() < 0.5 < np.abs(np.diff(pads[7])).max()
    assert (out[:, :4] == 2).all() and (out[:, 11:] == 0).all()
    kept = np.zeros(lat.shape, bool)
    kept[7, 7] = True  # a door's ground
    assert ft.evened(pads, lat, 0, 0, near, kept)[7, 7] == 3
    # level paving over the edge of a dig the LiDAR still has: no edge comes back
    lat[:, 7:] = -3.0
    level = np.zeros(lat.shape)
    assert (ft.evened(level, lat, 0, 0, near, np.zeros(lat.shape, bool)) == level).all()


def test_fill_raises_only_the_pit():
    h = np.full((200, 200), 100.0)
    h[50:60, 50:60] = 95.0  # dig
    h[70, 70] = 105.0  # higher ground stays
    old = ft.FILLS
    ft.FILLS = {"X": ((40, 40, 80, 80), -1.0)}
    try:
        out = ft.fill(h, 0, 0, 100.0)
    finally:
        ft.FILLS = old
    assert out[55, 55] == 99.0 and out[70, 70] == 105.0 and out[10, 10] == 100.0 and h[55, 55] == 95.0


def test_squares_lie_over_the_dig_and_keep_higher_ground():
    out, old = np.array([[-4.0, -4.0, 3.0, -4.0]]), ft.SQUARES
    ft.SQUARES = {"X": ([(1, -1), (5, -1), (5, 1), (1, 1)], 1.5)}
    try:
        ft.squares(out, 0, 0)
    finally:
        ft.SQUARES = old
    assert out[0].tolist() == [-4.0, 1.5, 3.0, -4.0]


def test_level_paving_where_two_walls_meet_blends_into_the_ground_round_it():
    out, old = np.full((1, 6), 1.0), ft.MEETS
    ft.MEETS = {"square": ([(-1, -1), (3, -1), (3, 1), (-1, 1)], 0.0)}
    try:
        ft.meets(out, 0, 0)
    finally:
        ft.MEETS = old
    assert np.allclose(out, [[0, 0, 1 / 6, 0.5, 5 / 6, 1]])


def test_the_way_down_under_macewan_student_centre_keeps_its_grade_to_the_tunnel_the_routes_go_through():
    t = json.loads((ft.DATA / "terrain.json").read_text())["tin"]
    y = {(t["x0"] + 2 * i, t["z0"] + 2 * j): h / 10 for i, j, h in zip(*[iter(t["v"])] * 3)}
    assert y[-161, -100] == y[-161, -96] == 0.4


def test_a_way_down_has_its_grade_between_the_walls_and_the_ground_stays_outside():
    out, old = np.full((3, 4), 4.0), ft.DOWN
    ft.DOWN = [((1, 1, 5, 3), [(0, 3.0), (4, 1.0)])]
    try:
        ft.ways_down(out, 0, 0)
    finally:
        ft.DOWN = old
    assert out.tolist() == [[4.0] * 4, [4.0, 2.0, 1.0, 4.0], [4.0] * 4]


def test_sills_bring_the_ground_back_to_a_door():
    # building over x 0..10 (base 0, levelled); the real ground is 3 up everywhere, the door on its west wall at x 0 on a floor at 3.2
    lat, out, near = np.full((1, 31), 3.0), np.zeros((1, 31)), {"A": box(0, -1, 10, 1)}
    ft.sills(out, lat, -40, 0, near, [{"x": 0, "z": 0, "y": 3.2, "reach": 24}])
    at = dict(zip(range(-40, 21, 2), out[0].round(2).tolist()))
    assert at[-2] == at[0] == at[2] == 3.2  # level with the door, and just behind it
    assert at[-10] == 3.0 and at[-20] == 1.5 and at[-24] == 0  # the real ground, then back to what was there
    assert at[4] == at[8] == 0  # inside the walls the ground floor's plan stays clear
