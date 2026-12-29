"""Closed construction areas marked on the campus graph's walks (scripts/nav_closed.py)."""

import json
import sys
from pathlib import Path

import shapely

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "scripts"))
import nav_closed  # noqa: E402
from build_layout import to_world  # noqa: E402
from fetch_amenities import closed_areas, listed  # noqa: E402

RING = [[0, 0], [100, 0], [100, 100], [0, 100], [0, 0]]
AREAS = closed_areas({"constructionAreas": {"features": [{"path": RING, "attrs": {"OBJECTID": 1, "Note": "No entry. "}}]}})


def marked(*ends, kind="walk", areas=AREAS):
    """The closed note of an edge between each pair of points, with one walk through the area beside them."""
    ends = [*ends, ((40, 40), (60, 60))]
    edges = [{"from": str(a), "to": str(b), "kind": kind if i < len(ends) - 1 else "walk"} for i, (a, b) in enumerate(ends)]
    nav_closed.mark(edges, {str(p): p for e in ends for p in e}, areas)
    return [e.get("closed") for e in edges[:-1]]


def test_only_walks_that_go_into_a_closed_area_are_marked_with_its_note():
    # inside, into it; past a corner, up to the edge, beside it
    ends = [((50, 50), (60, 50)), ((-10, 50), (10, 50)), ((-10, 5), (5, -10)), ((-50, 0), (0, 0)), ((-10, 20), (-10, 80))]
    assert marked(*ends) == ["No entry.", "No entry.", None, None, None]
    assert marked(ends[0], kind="building_link") == [None]  # a bridge or tunnel is not on the ground
    walks = [{"from": a, "to": b, "kind": "walk"} for a, b in (("path", "exit"), ("hall", "bend"))]
    nav_closed.mark(walks, {"path": (50, 50), "exit": (60, 50)}, AREAS)  # nor is the walk to where one bends: its ends are indoors
    assert [e.get("closed") for e in walks] == ["No entry.", None]


def test_an_area_the_data_no_longer_lists_marks_nothing():
    assert marked(((50, 50), (60, 50)), areas=closed_areas({"constructionAreas": {"features": []}})) == [None]


def test_the_areas_of_the_data_have_a_note_and_a_closed_outline():
    for a in closed_areas(json.loads((ROOT / "data/map_layers.json").read_text())["layers"]):
        assert a["note"] and len(a["ring"]) > 3 and a["ring"][0] == a["ring"][-1]


def test_known_fences_stand_in_for_the_outline_they_were_drawn_against():
    layers = {"constructionAreas": {"features": [{"path": RING, "attrs": {"Note": "No entry. "}}]}}
    site = {"note": "No entry.", "listed": RING, "seen": "May 2026", "fenced": [[[51.078, -114.13], [51.078, -114.129], [51.079, -114.129], [51.078, -114.13]]]}
    (area,) = closed_areas(layers, [site])
    assert (area["ring"][0], area["listed"], area["seen"]) == ([0, 0], RING, "May 2026")
    assert listed(layers, site)
    redrawn = {**site, "listed": RING[1:]}
    assert closed_areas(layers, [redrawn]) == closed_areas(layers) and not listed(layers, redrawn)


def test_the_lanes_round_a_fence_join_the_walkways_and_keep_out_of_every_closed_area():
    layers, sites = json.loads((ROOT / "data/map_layers.json").read_text())["layers"], json.loads((ROOT / "data/worksites_manual.json").read_text())["sites"]
    now = [s for s in sites if listed(layers, s)]
    ways, kerbs = nav_closed.lanes(now, json.loads((ROOT / "data/osm_paths.json").read_text())["ways"])
    for w in ways:
        line = shapely.LineString(to_world(w["ring"]))
        assert line.length < 100 and len(w["nodes"]) == len(w["ring"])
        assert not any(line.intersects(shapely.Polygon(a["ring"])) for a in closed_areas(layers, sites)), w["id"]
    assert set(kerbs) <= {f"osm/{n}" for w in ways for n in w["nodes"]}


def test_a_lane_that_lost_an_end_is_left_out():
    lane, ways = {"from": 1, "to": 2, "line": [[0, 1]], "kerb": 0}, [{"id": 9, "nodes": [1, 2], "ring": [[0, 0], [0, 2]]}]
    assert nav_closed.lanes([{"lanes": [{**lane, "to": 3}, lane]}], ways) == (
        [{"id": -1, "highway": "footway", "nodes": [1, "lane-1.0", 2], "ring": [[0, 0], [0, 1], [0, 2]]}], {"osm/lane-1.0": {"barrier": "kerb", "kerb": "raised"}})
