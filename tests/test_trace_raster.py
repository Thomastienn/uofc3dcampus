import json
import shutil
import sys
from pathlib import Path

import cv2
import numpy as np
import pytest
import shapely

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "scripts"))
import trace_raster as tr  # noqa: E402
import trace_ocr  # noqa: E402
import trace_walls as tw  # noqa: E402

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


def crosses(walls, x, y0=30, y1=110):
    """Does a traced wall run along x between y0 and y1 (px)?"""
    return any(abs(a - x) < 4 and abs(b - x) < 4 and min(p, q) < y1 and max(p, q) > y0 for a, p, b, q in walls)


@pytest.mark.parametrize("colour,width,wall", [((0, 0, 255), 2, False), ((200, 200, 200), 4, True), ((200, 200, 200), 1, False), ((230, 200, 180), 4, False)])
def test_which_line_across_a_room_is_a_wall(colour, width, wall):
    """Red parts two numbers of one open floor (HNSC); thick light grey is glass (MTH), thin is a pattern, blue is the screenshot's own."""
    img = np.full((140, 240, 3), 255, np.uint8)
    cv2.rectangle(img, (20, 20), (220, 120), (0, 0, 0), 2)
    cv2.line(img, (120, 20), (120, 120), colour, width)
    rooms, walls = tr.trace(img, {"101": (60, 70), "102Z": (180, 70)}, MPX)
    assert crosses(walls, 120) == wall and crosses(walls, 220)
    if colour == (0, 0, 255):  # both numbers reach the line and no gap is left between them
        assert max(x for x, _ in rooms["101"]) >= 118 and min(x for x, _ in rooms["102Z"]) <= 122


def test_a_floor_read_by_eye_lies_over_the_traced_one():
    """One open room: a strip of it is hall 103Z, a corner is open to the floor below, and one line in it is no wall."""
    img = np.full((140, 340, 3), 255, np.uint8)
    cv2.rectangle(img, (20, 20), (320, 120), (0, 0, 0), 2)
    cv2.line(img, (120, 20), (120, 120), (0, 0, 0), 1)
    box = lambda x0, y0, x1, y1: [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]  # noqa: E731
    areas = [("open", box(117, 24, 123, 117)), ("103Z", box(120, 20, 200, 120)), ("none", box(260, 20, 320, 120))]
    rooms, walls = tr.trace(img, {"101": (60, 70), "102": (230, 70)}, MPX, tr.filled(box(20, 20, 320, 120), img.shape[:2]), areas)
    grow = tr.GROW_M / MPX + 2
    for name, (lo, hi) in {"101": (20, 120), "103Z": (120, 200), "102": (200, 260)}.items():
        xs = [x for x, _ in rooms[name]]
        assert abs(min(xs) - lo) <= grow and abs(max(xs) - hi) <= grow, (name, min(xs), max(xs))
    assert set(rooms) == {"101", "102", "103Z"}  # no rim of the void is left as a hall
    assert not crosses(walls, 120)


def plan(w=240):
    """A building 20 px inside the page, and the mask of it."""
    img = np.full((140, w, 3), 255, np.uint8)
    cv2.rectangle(img, (20, 20), (w - 20, 120), (0, 0, 0), 2)
    return img, tr.filled(box(20, 20, w - 20, 120), img.shape[:2])


def box(x0, y0, x1, y1):
    return [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]


def across(ring):
    xs = [x for x, _ in ring]
    return min(xs), max(xs)


def test_the_floor_in_a_doorway_a_bit_wider_than_a_metre_goes_to_the_rooms_beside_it():
    img, inside = plan()
    cv2.rectangle(img, (115, 20), (125, 120), (0, 0, 0), -1)
    img[61:80, 110:131] = 255
    img[59:81, 118:123] = 255  # wider between its frames
    rooms, _ = tr.trace(img, {"101": (60, 70), "102Z": (180, 70)}, MPX, inside)
    assert across(rooms["101"])[1] >= across(rooms["102Z"])[0]


def test_the_swing_of_a_door_is_part_of_the_room_behind_the_door():
    """The leaf and its arc close the swing off from the room it is in; it opens on the other one."""
    img, inside = plan()
    cv2.line(img, (120, 20), (120, 60), (0, 0, 0), 2)
    cv2.line(img, (120, 80), (120, 120), (0, 0, 0), 2)
    cv2.line(img, (120, 60), (100, 60), (0, 0, 0), 1)
    cv2.ellipse(img, (120, 60), (20, 20), 0, 90, 180, (0, 0, 0), 1)
    rooms, _ = tr.trace(img, {"101": (50, 90), "102Z": (180, 70)}, MPX, inside)
    assert across(rooms["102Z"])[0] <= 102


def test_what_an_area_read_by_eye_leaves_of_a_floor_goes_with_it_but_not_through_a_wall():
    img, inside = plan()
    rooms, _ = tr.trace(img, {"101": (60, 70)}, MPX, inside, [("102Z", box(140, 30, 212, 112))])
    assert across(rooms["102Z"])[1] >= 218  # the strip between the area and the wall
    cv2.rectangle(img, (123, 20), (129, 120), (0, 0, 0), -1)
    cv2.line(img, (111, 20), (111, 54), (0, 0, 0), 1)  # a niche of 101 at the wall to 102Z
    rooms, _ = tr.trace(img, {"101": (50, 90)}, MPX, inside, [("102Z", box(130, 20, 220, 120)), ("103Z", box(20, 100, 122, 120))])
    assert across(rooms["102Z"])[0] >= 126


def test_a_stair_read_by_eye_has_that_outline_and_no_square():
    img, inside = plan()
    for y in range(40, 101, 4):
        cv2.line(img, (140, y), (200, y), (0, 0, 0), 1)
    rooms, _ = tr.trace(img, {"101": (60, 70), "104Y": (170, 70)}, MPX, inside, [("104Y", box(150, 40, 170, 60))])
    assert max(abs(a - b) for a, b in zip(across(rooms["104Y"]), (150, 170))) <= tr.GROW_M / MPX + 1


def test_on_a_coarse_scan_a_faint_line_is_a_wall_only_between_two_spaces():
    dark, faint, owner = np.zeros((160, 400), bool), np.zeros((160, 400), bool), np.full((160, 400), 3)
    owner[:80, :200], owner[80:, :200] = 1, 2
    faint[80, 20:180] = faint[80, 220:380] = True
    walls = tw.find(dark, faint, owner, 0.1)
    assert walls and max(max(x0, x1) for x0, _, x1, _ in walls) <= 180
    assert not tw.find(dark, faint, owner, 0.05)  # a finer scan shows its walls in dark ink


def test_a_break_in_a_wall_is_closed_where_there_is_faint_ink_and_a_doorway_is_not():
    dark = np.zeros((160, 400), bool)
    dark[80, 20:100] = dark[80, 120:200] = dark[80, 240:300] = dark[80, 320:380] = True
    dark[20:140, [20, 200, 240, 380]] = True
    faint = dark.copy()
    faint[80, 100:120] = True
    walls = shapely.union_all(shapely.linestrings(np.reshape(tw.find(dark, faint, np.ones(dark.shape, int), 0.1), (-1, 2, 2)))).buffer(2)
    assert walls.contains(shapely.box(95, 79.5, 125, 80.5)) and not walls.intersects(shapely.Point(310, 80))


def test_what_is_read_by_eye_of_a_page(tmp_path, monkeypatch):
    """A number with no area is a misread, one with a number in place of areas is that number; spaces without a number, and a wall."""
    cv2.imwrite(str(tmp_path / "scan.png"), plan(340)[0][19:121, 19:321])  # the building fills the page
    text = lambda t, x: {"id": f"t{x}", "kind": "text", "layer": "Room Numbers", "text": t, "bbox": [x - 5, 45, x + 5, 55]}  # noqa: E731
    floor = {"id": "T/FB1", "pageSize": [302, 102], "primitives": [{"kind": "image", "src": "scan.png", "transform": [302, 0, 0, 102, 0, 0], "bbox": [0, 0, 302, 102]}, text("101", 40), text("888", 70), text("192Z", 130)]}
    monkeypatch.setattr(tr, "DATA", tmp_path)
    monkeypatch.setattr(tr, "AREAS", {"T/FB1": {"888": [], "192Z": "102Z", "corridor": [[[160, 0], [190, 100]]], "corridor 2": [[[190, 0], [220, 100]]],
                                               "room": [[[220, 0], [260, 100]]], "stair": [[[260, 0], [300, 100]]], "wall": [[[220, 0], [220, 100]]]}})
    assert tr.trace_floor(floor, {"region": [0, 0, 302, 102], "mpp": MPX, "y": -4, "origin": [0, 0]})
    assert [(s["label"], s["kind"], s["kindSource"]) for s in floor["spaces"]] == [
        ("101", "unknown", "none"), ("102Z", "corridor", "suffix"), (None, "corridor", "manual"), (None, "corridor", "manual"), (None, "unknown", "manual"), (None, "stair", "manual")]
    assert [[220, 0], [220, 100]] in floor["walls"]


def test_the_printed_numbers_are_no_walls():
    """A number as wide as its hall does not cut the hall in two; a wall that touches it stays."""
    if not shutil.which("tesseract"):
        pytest.skip("tesseract not installed")
    img = np.full((200, 400, 3), 255, np.uint8)
    cv2.rectangle(img, (10, 80), (390, 116), (0, 0, 0), 2)
    for name, at in {"101": (60, 50), "104Y": (60, 160), "105": (260, 160), "102Z": (200, 106)}.items():
        cv2.putText(img, name, at, cv2.FONT_HERSHEY_SIMPLEX, 0.6, (0, 0, 0), 2)
    _, printed = tr.ocr_labels(img)
    assert printed[90:108, 200:250].any() and not printed[78:83].any() and not printed[114:119].any()
    assert (np.where(printed[..., None], 255, img)[84:113, 14:386] > 200).all()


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
    got, _ = tr.ocr_labels(img)
    assert set(got) == set(want), got
    for name, (x, y) in want.items():  # putText anchors bottom-left; centre is up and right
        assert x < got[name][0] < x + 60 and y - 15 < got[name][1] < y, (name, got[name])


def test_a_number_with_a_digit_more_than_the_others_is_a_misread():
    if not shutil.which("tesseract"):
        pytest.skip("tesseract not installed")
    img = np.full((200, 400, 3), 255, np.uint8)
    for name, at in {"101": (60, 60), "102Z": (260, 60), "1104": (60, 150), "105": (260, 150)}.items():
        cv2.putText(img, name, at, cv2.FONT_HERSHEY_SIMPLEX, 0.6, (0, 0, 0), 2)
    assert set(tr.ocr_labels(img)[0]) == {"101", "102Z", "105"}


def test_a_plan_pasted_over_an_older_one_is_read_and_the_rooms_under_it_are_not(tmp_path, monkeypatch):
    """The image is turned a quarter on the page. Of the old rooms only the part of a bridge past the image is kept."""
    img, _ = plan(340)
    cv2.line(img, (170, 20), (170, 60), (0, 0, 0), 2)
    cv2.line(img, (170, 80), (170, 120), (0, 0, 0), 2)
    cv2.imwrite(str(tmp_path / "plan.png"), img[19:121, 19:321])
    old = lambda i, x0, y0, x1, y1: {"kind": "path", "id": i, "layer": "", "fill": [0.96078] * 3, "stroke": [0.43137] * 3, "strokeWidth": 0.7, "bbox": [x0, y0, x1, y1],  # noqa: E731
                                     "commands": [["M", x0, y0], ["L", x1, y0], ["L", x1, y1], ["L", x0, y1], ["Z"]]}
    image = {"kind": "image", "id": "im", "src": "plan.png", "transform": [0, 302, -102, 0, 102, 0], "bbox": [0, 0, 102, 302]}
    floor = {"id": "T/F02", "pageSize": [400, 400], "primitives": [old("hidden", 10, 10, 90, 140), old("bridge", 30, 290, 70, 390), image]}
    monkeypatch.setattr(tr, "DATA", tmp_path)
    monkeypatch.setattr(tr, "ocr_labels", lambda img, again: ({}, np.zeros(img.shape[:2], bool)))
    monkeypatch.setattr(tr, "footprints", lambda: shapely.box(-1e3, -1e3, 1e3, 1e3))
    monkeypatch.setattr(tr, "AREAS", {"T/F02": {"201": [[[50, 70]]], "202Z": [[[50, 230]]]}})
    assert tr.trace_floor(floor, {"mpp": MPX, "y": 4, "origin": [0, 0]})
    (a, b, bridge) = floor["spaces"]
    assert (a["label"], b["label"], b["kind"]) == ("201", "202Z", "corridor") and a["centroid"] == [50, 70]
    down = lambda s: (min(y for _, y in s["polygon"]), max(y for _, y in s["polygon"]))  # noqa: E731
    assert down(a)[1] < 160 and down(b)[0] > 140 and down(b)[1] < 310  # along the page, not across it
    assert bridge["shapeIds"] == ["bridge"] and down(bridge)[0] >= 300 and down(bridge)[1] == 390


def test_what_an_image_leaves_of_an_old_room_joins_the_traced_one_of_its_number():
    """The corridor goes on past the image: one space, with walls along the part the image does not draw."""
    ring = lambda x0, y0, x1, y1: [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]  # noqa: E731
    floor = {"id": "T/F02", "walls": [], "spaces": [{"id": "T/F02/s0", "label": "223Z", "kind": "corridor", "shapeIds": [], "polygon": ring(0, 0, 40, 100), "centroid": [20, 50], "areaM2": 10}]}
    tr.add_left_over(floor, [({"id": "old", "label": "223Z", "kind": "corridor", "shapeIds": ["p"]}, shapely.box(0, 102, 40, 200))], MPX)
    (s,) = floor["spaces"]
    assert (s["id"], s["centroid"], s["shapeIds"]) == ("T/F02/s0", [20, 50], [])
    assert shapely.Polygon(s["polygon"]).bounds == pytest.approx((0, 0, 40, 200), abs=0.1)
    assert s["areaM2"] == pytest.approx(20, abs=0.2)
    ends = [p for w in floor["walls"] for p in w]
    assert [0, 200] in ends and [40, 200] in ends and all(y > 100 for _, y in ends)


def test_a_word_the_sheet_gives_no_number_for_is_read_again_alone(monkeypatch):
    img = np.full((200, 400, 3), 255, np.uint8)
    cv2.putText(img, "101", (60, 60), cv2.FONT_HERSHEY_SIMPLEX, 0.6, (0, 0, 0), 2)
    seen = []
    monkeypatch.setattr(trace_ocr, "ocr", lambda img, psm: seen.append(psm) or (["\t".join(["0"] * 11 + ["101"])] if psm == 8 else []))
    assert tr.ocr_labels(img)[0] == {} and seen == [6]
    assert list(tr.ocr_labels(img, again=True)[0]) == ["101"] and seen == [6, 6, 8]


def test_every_plan_that_is_an_image_is_read():
    """A placed floor whose plan is an image over the page has walls and the rooms of that image, none drawn under it."""
    data = Path(__file__).resolve().parent.parent / "data"
    placed = {f for b in json.loads((data / "layout.json").read_text())["buildings"].values() for f in b["floors"]}
    floors = [f for b in json.loads((data / "campus.json").read_text())["buildings"] for f in json.loads((data / b["file"]).read_text())["floors"] if f["id"] in placed and tr.pasted(f)]
    assert {"EDC/F01", "EDT/F03", "PF/F02", "PF/F03", "PF/F04", "SA/FB1"} <= {f["id"] for f in floors}
    bad = [f["id"] for f in floors if not f.get("walls") or len(f["spaces"]) < 5 or sum(bool(s["shapeIds"]) for s in f["spaces"]) > 1]
    assert not bad
