import shutil
import sys
from pathlib import Path

import cv2
import numpy as np
import pytest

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
    rooms, _ = tr.trace(img, {"101": (60, 70)}, MPX)
    assert len(rooms) == 2 and "101" in rooms  # the unlabelled room stays, as an int key (walkable)


def test_outdoor_area_closed_by_light_site_lines_is_cut_by_allowed():
    """A plaza drawn in light grey next to the building joins its outline; the footprint mask drops it."""
    img = np.full((140, 340, 3), 255, np.uint8)
    cv2.rectangle(img, (20, 20), (220, 120), (0, 0, 0), 2)
    cv2.rectangle(img, (220, 20), (320, 120), (200, 200, 200), 2)  # light site line: planter / plaza edge
    rooms, _ = tr.trace(img, {"101": (120, 70), "125V": (270, 70)}, MPX)
    assert "125V" in rooms  # without a mask the plaza is a room
    allowed = np.zeros(img.shape[:2], bool)
    allowed[:, :230] = True
    rooms, _ = tr.trace(img, {"101": (120, 70), "125V": (270, 70)}, MPX, allowed)
    assert set(rooms) == {"101"} and max(x for x, _ in rooms["101"]) <= 230 + tr.GROW_M / MPX  # + GROW_M


def test_stair_with_no_free_floor_still_gets_a_shaft():
    """A stair well drawn as dense treads has no free floor, but its number still makes a space."""
    img = np.full((140, 240, 3), 255, np.uint8)
    cv2.rectangle(img, (20, 20), (220, 120), (0, 0, 0), 2)
    for y in range(40, 101, 4):
        cv2.line(img, (140, y), (200, y), (0, 0, 0), 1)
    rooms, _ = tr.trace(img, {"101": (60, 70), "104Y": (170, 70)}, MPX)
    xs, ys = zip(*rooms["104Y"])
    assert min(xs) <= 145 and max(xs) >= 195 and min(ys) <= 45 and max(ys) >= 95  # ~3 m square


def test_ocr_reads_room_numbers_printed_in_the_image():
    """Numbers baked into the image (no vector text) are read back with their positions."""
    if not shutil.which("tesseract"):
        pytest.skip("tesseract not installed")
    img = np.full((200, 400, 3), 255, np.uint8)
    cv2.rectangle(img, (10, 10), (390, 190), (0, 0, 0), 2)
    cv2.line(img, (200, 10), (200, 190), (0, 0, 0), 2)
    want = {"101": (60, 60), "102Z": (260, 60), "104Y": (60, 150), "105": (260, 150)}
    for name, (x, y) in want.items():
        cv2.putText(img, name, (x, y), cv2.FONT_HERSHEY_SIMPLEX, 0.6, (0, 0, 0), 2)
    got = tr.ocr_labels(img)
    assert set(got) == set(want), got
    for name, (x, y) in want.items():  # putText anchors bottom-left; centre is up and right
        assert x < got[name][0] < x + 60 and y - 15 < got[name][1] < y, (name, got[name])
