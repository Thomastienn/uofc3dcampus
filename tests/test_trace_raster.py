import sys
from pathlib import Path

import cv2
import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "scripts"))
import trace_raster as tr  # noqa: E402

MPX = 0.05  # m per px


def test_two_rooms_split_at_doorway_and_walls_found():
    """10 x 5 m building, a wall across it at x=5 m with a 1 m door; one label per side."""
    img = np.full((140, 240, 3), 255, np.uint8)
    cv2.rectangle(img, (20, 20), (220, 120), (0, 0, 0), 2)
    cv2.line(img, (120, 20), (120, 60), (0, 0, 0), 2)
    cv2.line(img, (120, 80), (120, 120), (0, 0, 0), 2)  # door gap 60..80 px = 1 m
    rooms, walls = tr.trace(img, {"101": (60, 70), "102Z": (180, 70), "999": (5, 5)}, MPX)
    assert set(rooms) == {"101", "102Z"}  # label outside the building is dropped
    for name, (lo, hi) in {"101": (15, 130), "102Z": (110, 226)}.items():  # walls +- GROW_M
        xs = [x for x, _ in rooms[name]]
        assert lo <= min(xs) and max(xs) <= hi, (name, min(xs), max(xs))
    assert any(abs(x0 - 220) < 3 and abs(x1 - 220) < 3 for x0, _, x1, _ in walls)  # east wall


def test_stair_with_no_free_floor_still_gets_a_shaft():
    """A stair well drawn as dense treads has no free floor, but its number still makes a space."""
    img = np.full((140, 240, 3), 255, np.uint8)
    cv2.rectangle(img, (20, 20), (220, 120), (0, 0, 0), 2)
    for y in range(40, 101, 4):
        cv2.line(img, (140, y), (200, y), (0, 0, 0), 1)
    rooms, _ = tr.trace(img, {"101": (60, 70), "104Y": (170, 70)}, MPX)
    xs, ys = zip(*rooms["104Y"])
    assert min(xs) <= 145 and max(xs) >= 195 and min(ys) <= 45 and max(ys) >= 95  # ~3 m square
