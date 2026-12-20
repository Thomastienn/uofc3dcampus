import sys
from pathlib import Path

import pymupdf

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "scripts"))
import floorplan_geom as fg  # noqa: E402
import floorplan_semantics as fs  # noqa: E402
import floorplan_text as ft  # noqa: E402
import parse_floorplans as pf  # noqa: E402


def test_items_to_commands_joins_subpaths_and_closes():
    P = pymupdf.Point
    items = [("l", P(0, 0), P(10, 0)), ("l", P(10, 0), P(10, 10)), ("l", P(20, 20), P(30, 20))]
    assert fg.items_to_commands(items, True) == [
        ["M", 0, 0], ["L", 10, 0], ["L", 10, 10], ["M", 20, 20], ["L", 30, 20], ["Z"]]


def test_items_to_commands_rect():
    cmds = fg.items_to_commands([("re", pymupdf.Rect(0, 0, 2, 1), -1)], False)
    assert cmds == [["M", 0, 0], ["L", 2, 0], ["L", 2, 1], ["L", 0, 1], ["Z"]]


def test_area_centroid_and_inside():
    sq = [(0, 0), (4, 0), (4, 2), (0, 2)]
    area, c = fg.area_centroid(sq)
    assert area == 8 and c == (2, 1)
    assert fg.inside((1, 1), sq) and not fg.inside((5, 1), sq)


def test_flatten_samples_curves():
    rings = fg.flatten([["M", 0, 0], ["C", 0, 10, 10, 10, 10, 0], ["L", 5, -5]])
    assert len(rings) == 1 and len(rings[0]) == 1 + 8 + 1 and rings[0][8] == (10, 0)


def _char(ch, x, y, w=4):
    return (ord(ch), 0, (x, y), (x, y - 7, x + w, y + 1))


def test_split_runs_breaks_lines_and_gaps():
    chars = [_char("A", 0, 10), _char("B", 4, 10), _char("C", 0, 20), _char("D", 40, 20)]
    runs = ft.split_runs(chars, (1, 0), 7)
    assert ["".join(chr(c[0]) for c in r) for r in runs] == ["AB", "C", "D"]


def test_decode_uses_gotham_gid_table():
    table = {("Gotham", 11): "K"}
    assert ft.decode((0xFFFD, 11), "GothamNarrow-Medium", table) == "K"
    assert ft.decode((ord("x"), 11), "GothamNarrow-Medium", table) == "x"
    assert ft.decode((0xFFFD, 99), "Calibri", table) == "�"


def test_title_and_floor_order():
    m = pf.TITLE.match("Administration (AD) - Floor B1")
    assert m.group("level") == "B1"
    assert pf.floor_order("03", 0) == 3
    assert pf.floor_order("B2", 0) == -2
    assert pf.floor_order("P2", 0, top=5) == 7
    assert pf.floor_order("02", 0) < pf.floor_order("02A", 0) < pf.floor_order("03", 0)
    assert pf.floor_order("Mezz", 1005) == 1005


def test_room_label_and_building_match():
    assert all(fs.ROOM_LABEL.match(s) for s in ["100A", "1W-110", "8E06V", "C-120Z"])
    assert not any(fs.ROOM_LABEL.match(s) for s in ["Lot", "AD", "-12"])
    ids = {fs.norm("Arts Building and Parkade"): "AB", "ad": "AD"}
    assert fs.match_building("Art Building and Parkade", ids) == "AB"
    assert fs.match_building("AD", ids) == "AD"
    assert fs.match_building("TRW", ids) is None


def test_place_penthouses_above_top_storey():
    floors = [{"level": l, "order": pf.floor_order(l, 1000 + i)} for i, l in enumerate(["B1", "01", "05", "P1", "P2", "Mezz"])]
    pf.place_penthouses(floors)
    assert [f["order"] for f in floors] == [-1, 1, 5, 6, 7, 1005]


def test_place_penthouses_after_half_level():
    floors = [{"level": l, "order": pf.floor_order(l, 0)} for l in ["04", "04A", "P1"]]
    pf.place_penthouses(floors)
    assert floors[-1]["order"] == 5
