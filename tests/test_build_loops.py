import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "scripts"))
import build_loops as bl  # noqa: E402

DOC = json.loads((ROOT / "data/map_layers.json").read_text())
OUT, LEFT_OUT = bl.build(DOC)


def test_join_orders_and_turns_segments_and_bridges_no_gap():
    a, b, c = [[0, 0], [4, 0]], [[4, 3], [4, 0]], [[4, 3], [0, 0]]
    assert bl.join([a, c, b]) == [[0, 0], [4, 0], [4, 3], [0, 0]]
    assert bl.join([a, b]) is None, "open"
    assert bl.join([a, b, [[4, 3.1], [0, 0]]]) is None, "a gap"
    assert bl.join([a, b, c, [[9, 9], [9, 8], [9, 9]]]) is None, "a piece apart"


def test_each_loop_is_one_ring_of_every_segment_and_the_source_s_length():
    segments = {}
    for f in DOC["layers"]["wellnessRoutes"]["features"]:
        segments.setdefault(f["attrs"]["RTE_NAME"], []).append(f)
    for loop in OUT["loops"]:
        own = segments[loop["name"]]
        steps = {frozenset(map(tuple, s)) for s in zip(loop["path"], loop["path"][1:])}
        assert loop["path"][0] == loop["path"][-1]
        assert steps == {frozenset(map(tuple, s)) for f in own for s in zip(f["path"], f["path"][1:])}, loop["name"]
        assert {f["attrs"]["RTE_LEN"] for f in own} == {loop["km"]}
        assert abs(bl.length(loop["path"]) - loop["km"] * 1000) <= bl.TOLERANCE * loop["km"] * 1000, loop["name"]


def test_loops_kept_and_left_out():
    assert [l["name"] for l in OUT["loops"]] == ["Boundary Loop", "Mathison Loop", "Schulich Stroll", "Sciences Loop",
                                                 "University District Loop", "Werklund Wellness Walk"]
    # the first, second and third miss segments the fetch dropped as off campus
    assert LEFT_OUT == ["ACH Pond Loop", "Pond Loop", "Soccer Fields Loop", "Walk to Village Ice Cream"]


def test_loops_json_is_up_to_date_and_dated():
    assert json.loads((ROOT / "data/loops.json").read_text()) == OUT, "run python3 scripts/build_loops.py"
    assert [c["read"] for c in OUT["credits"]] == [DOC["fetched"]]
