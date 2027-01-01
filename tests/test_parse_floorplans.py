import json
import sys
from pathlib import Path

import pymupdf
import pytest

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


GREY, BLACK, CREAM = [0.96078] * 3, [0.43137] * 3, [1.0, 0.98824, 0.94118]


def shape(pid, x0, y0, x1, y1, fill, stroke=BLACK, width=0.7):
    return {"kind": "path", "id": pid, "layer": "", "fill": fill, "stroke": stroke, "strokeWidth": width, "bbox": [x0, y0, x1, y1],
            "commands": [["M", x0, y0], ["L", x1, y0], ["L", x1, y1], ["L", x0, y1], ["Z"]]}


def words(tid, text, x, y, font="GothamNarrow-Book", size=7):
    return {"kind": "text", "id": tid, "layer": "", "text": text, "font": font, "size": size, "bbox": [x, y, x + 10, y + 6]}


def test_semantics_labels_smallest_space_and_reads_scale_bar():
    prims = [shape("suite", 0, 0, 100, 100, GREY), shape("office", 10, 10, 40, 40, GREY), shape("gym", 200, 0, 300, 100, [0.2, 0.9, 0.2]),
             shape("bar", 500, 480, 560, 482, list(fs.RED), None, 0), shape("arrow", 570, 470, 580, 490, list(fs.RED), None, 0),
             shape("ours", 0, 200, 100, 300, [0.78039, 0.78431, 0.79216], None, 0), shape("theirs", 200, 200, 300, 300, [0.78039, 0.78431, 0.79216], None, 0),
             shape("halo", 19, 19, 31, 27, [1.0] * 3, [1.0] * 3, 1.5),
             words("t1", "100A", 20, 20), words("t2", "100", 60, 60), words("t3", "12W", 245, 45),
             words("t4", "10", 520, 485, "Calibri"), words("t5", "m", 532, 485, "Calibri"),
             words("t6", "Art Building", 40, 240, size=10), words("t7", "Biology", 240, 240, size=10)]
    spaces, features, ann = fs.semantics("AB/F01", prims, {"artbuilding": "AB", "biology": "BI"}, {"AB"})
    assert [(s["shapeIds"], s["label"], s["kind"], s["kindSource"]) for s in spaces] == [
        (["suite"], "100", "room", "color"), (["office"], "100A", "room", "color"), (["gym"], "12W", "washroom", "suffix")]
    assert spaces[1]["haloIds"] == ["halo"] and "haloIds" not in spaces[0]
    assert ann["scaleBar"] == {"meters": 10.0, "lengthPt": 60, "primitiveIds": ["bar", "t4", "t5"]}
    assert ann["northArrow"]["primitiveIds"] == ["arrow"]
    assert [(f["kind"], f["name"], f["refBuildingId"]) for f in features] == [("building_footprint", "Art Building", "AB"), ("neighbour_building", "Biology", "BI")]


def test_semantics_keeps_the_number_nearer_the_middle_of_a_space():
    prims = [shape("hall", 0, 0, 100, 100, CREAM), words("t1", "1Z", 5, 5), words("t2", "2Z", 45, 47), words("t3", "3Z", 80, 80)]
    (s,), _, _ = fs.semantics("AB/F01", prims, {}, set())
    assert (s["label"], s["labelId"], s["kind"]) == ("2Z", "t2", "corridor")


def test_semantics_gives_a_thin_space_the_number_printed_over_its_edge():
    """Three rooms in a row, the numbers a little to the left: 12's lies mostly in room 11, whose own is printed low."""
    prims = [shape("a", 0, 0, 40, 40, GREY), shape("b", 40, 0, 60, 40, GREY), shape("hall", 0, 40, 60, 60, CREAM),
             words("t1", "12", 32, 15), words("t2", "11", 18, 34), words("t3", "9Z", 20, 47)]
    spaces, _, _ = fs.semantics("AB/F01", prims, {}, set())
    assert [s["label"] for s in spaces] == ["11", "12", "9Z"]
    prims[1] = shape("b", 40, 0, 60, 40, CREAM)  # a hall takes no room's number
    assert [s["label"] for s in fs.semantics("AB/F01", prims, {}, set())[0]] == ["12", None, "9Z"]


def test_semantics_gives_a_space_the_number_printed_just_beside_it():
    prims = [shape("a", 0, 0, 40, 40, GREY), shape("far", 100, 0, 140, 40, GREY), words("t1", "11", 43, 15), words("t2", "12", 145, 15)]
    assert [s["label"] for s in fs.semantics("AB/F01", prims, {}, set())[0]] == ["11", None]  # 3 pt away, and 5


def test_a_stair_the_sheet_leaves_out_is_added_as_if_drawn():
    ring = lambda x0, y0, x1, y1: [["M", x0, y0], ["L", x1, y0], ["L", x1, y1], ["L", x0, y1], ["Z"]]  # noqa: E731
    floor = {**shape("a", 0, 0, 40, 40, GREY), "commands": ring(0, 0, 40, 40) + ring(1, 1, 9, 19) + ring(20, 20, 30, 30)}
    prims, spaces, features = [floor], [], [{"id": "AB/F02/f0", "kind": "floor_outline", "shapeIds": ["a"]}]
    pf.add_left_out("AB/F02", [{"foot": [[0, 0], [10, 0], [10, 20], [0, 20]], "rows": [{"n": 3, "x": [2, 8], "y": [1, 19]}]}], prims, spaces, features)
    (stair,), (_, steps) = spaces, features
    assert floor["commands"] == ring(0, 0, 40, 40) + ring(20, 20, 30, 30)  # the hole the stair stands in is gone, another stays
    assert (stair["kind"], stair["kindSource"], stair["label"], stair["centroid"]) == ("stair", "manual", None, [5, 10])
    assert steps["kind"] == "stair_lines" and [p["commands"] for p in prims if p["id"] in steps["shapeIds"]] == [[["M", x, 1], ["L", x, 19]] for x in (2, 5, 8)]


def parse_run(monkeypatch, tmp_path, *argv):
    (tmp_path / "manifest.json").write_text(json.dumps([{"ids": [i], "buildings": [i], "file": f"{i}.pdf"} for i in ("AB", "BI")]))
    (tmp_path / "parse_log.txt").write_text("the full run's\n")
    monkeypatch.setattr(pf, "PDF_DIR", tmp_path)
    monkeypatch.setattr(pf, "OUT_DIR", tmp_path)
    monkeypatch.setattr(pf, "build_glyph_table", lambda files: {})
    monkeypatch.setattr(pf, "parse_building", lambda e, glyphs, ids, images, log: log.append(f"{e['ids'][0]}: no spaces") or
                        {"id": e["ids"][0], "ids": e["ids"], "names": e["buildings"], "floors": []})
    pf.main(argv)
    return (tmp_path / "parse_log.txt").read_text()


def test_only_a_full_run_writes_the_log(monkeypatch, tmp_path, capsys):
    assert parse_run(monkeypatch, tmp_path, "AB") == "the full run's\n" and "AB: no spaces" in capsys.readouterr().out
    assert parse_run(monkeypatch, tmp_path) == "AB: no spaces\nBI: no spaces\n"


def test_a_mistyped_building_id_stops(monkeypatch, tmp_path):
    with pytest.raises(SystemExit, match="ABB"):
        parse_run(monkeypatch, tmp_path, "AB", "ABB")
