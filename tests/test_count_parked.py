import math
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "scripts"))
import count_parked as cp  # noqa: E402


def test_pixel_and_latlon_round_trip():
    x, y = cp.pixel(51.0776, -114.1300)
    lat, lon = cp.latlon(x, y)
    assert abs(lat - 51.0776) < 1e-9 and abs(lon + 114.13) < 1e-9
    assert cp.pixel(0, 0) == (2 ** 27, 2 ** 27)  # zoom 20 world centre


def test_metres_per_pixel_at_campus():
    assert 0.093 < cp.metres_per_pixel(51.08) < 0.095


def test_box_heading_follows_long_side():
    assert cp.box(0, 0, 50, 20, 0, 0.1) == (0.0, 5.0, 2.0)
    heading, long, short = cp.box(0, 0, 20, 50, math.radians(10), 0.1)
    assert heading == 100.0 and (long, short) == (5.0, 2.0)


def test_keep_drops_weaker_near_duplicates():
    strong, weak, apart = [0, 0, 0, 4, 2, 0.9, 0], [0.5, 0.5, 0, 4, 2, 0.3, 0], [3, 0, 0, 4, 2, 0.2, 0]
    assert cp.keep([weak, apart, strong]) == [strong, apart]
