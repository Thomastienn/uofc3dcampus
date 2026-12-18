import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "scripts"))
import fetch_transit as ft  # noqa: E402


def test_secs_counts_past_midnight():
    assert ft.secs("00:00:30") == 30
    assert ft.secs("25:10:00") == 25 * 3600 + 600


def test_project_is_the_world_frame():
    x, z = ft.project(51.078, -114.13)
    assert abs(x) < 1e-9 and abs(z) < 1e-9
    x, z = ft.project(51.079, -114.13)  # north is -z
    assert abs(z + 111.19) < 0.1


def test_runs_split_where_a_line_leaves_the_circle():
    pts = [(-2000, 0, 0), (-1000, 0, 1), (0, 0, 2), (2000, 0, 3), (0, 100, 4), (0, 200, 5)]
    assert ft.runs(pts, 1500) == [[(-1000, 0, 1), (0, 0, 2)], [(0, 100, 4), (0, 200, 5)]]
    assert ft.length([(0, 0), (3, 4), (3, 10)]) == 11


def test_arc_is_metres_along_the_run():
    run = [(0, 0, 1.0), (30, 40, 1.05), (30, 140, 1.15)]
    assert round(ft.arc(run, 1.10), 6) == 100
    assert ft.arc(run, 0.9) == 0
    assert ft.arc(run, 2) == 150


def test_place_is_the_nearest_point_on_the_right_pass():
    loop = [(0, 0, 0), (1000, 0, 1), (1000, 10, 1.01), (0, 10, 2.01)]  # out, and back 10 m to the side
    assert ft.place(loop, 300, 4, 280) == 300
    assert ft.place(loop, 300, 4, 1690) == 1710


def test_at_dist_interpolates_between_departure_and_next_arrival():
    stops = [(0.0, 100, 160), (1.0, 260, 260), (2.0, 400, 420)]
    assert ft.at_dist(stops, 0.5) == 210  # halfway from leaving stop 1 (160) to reaching stop 2 (260)
    assert ft.at_dist(stops, 1.5) == 330
    assert ft.at_dist(stops, -1) == 100  # before the first stop: its arrival
    assert ft.at_dist(stops, 3) == 420
