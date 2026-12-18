import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "scripts"))
import osm_features as of  # noqa: E402

WAY = {"type": "way", "id": 1, "geometry": [{"lat": 51.079, "lon": -114.129}, None, {"lat": 51.0791, "lon": -114.129}]}
LINE = [[51.079, -114.129], [51.0791, -114.129]]


def test_barrier_keeps_every_outdoor_kind_with_its_tags():
    tags = {"barrier": "fence", "fence_type": "railing", "height": "1.1"}
    assert of.barrier({**WAY, "tags": tags}) == {"osm": "way/1", "barrier": "fence", "type": "railing", "line": LINE, "tags": tags}
    assert of.barrier({**WAY, "tags": {"barrier": "hedge"}})["barrier"] == "hedge"
    assert of.barrier({**WAY, "tags": {"barrier": "fence", "indoor": "yes"}}) is None
    assert of.barrier({**WAY, "tags": {"highway": "footway"}}) is None


def test_point_keeps_what_stands_on_a_way():
    node = lambda **t: {"type": "node", "id": 2, "lat": 51.0, "lon": -114.0, "tags": t}
    assert of.point(node(barrier="lift_gate", access="delivery")) == {
        "osm": "node/2", "at": [51.0, -114.0], "tags": {"barrier": "lift_gate", "access": "delivery"}}
    assert of.point(node(traffic_calming="bump")) and of.point(node(highway="turning_circle"))
    assert of.point(node(highway="crossing", traffic_calming="no")) is None  # tagged as having none
    assert of.point({**WAY, "tags": {"barrier": "fence"}}) is None


def test_number_reads_metres_only():
    assert of.number({"width": "1.5"}, "width") == 1.5 and of.number({"width": "2 m"}, "width") == 2
    assert of.number({"maxheight": "6'6\""}, "maxheight") is None and of.number({}, "width") is None


def test_element_reads_a_row_of_osm_all_back():
    row = {"osm": "n5", "at": [51.0, -114.0], "tags": {"a": "b"}}
    assert of.element(row) == {"type": "node", "id": 5, "tags": {"a": "b"}, "lat": 51.0, "lon": -114.0}
    way = {"osm": "w6", "line": [[51.0, -114.0], None, [51.002, -114.004]], "tags": {}}
    assert of.element(way)["center"] == {"lat": 51.001, "lon": -114.002}
    rel = {"osm": "r7", "members": [{"osm": "w6", "role": "outer", "line": way["line"]}], "tags": {}}
    assert of.element(rel)["center"] == {"lat": 51.001, "lon": -114.002}


def test_inside():
    ring = [[0, 0], [0, 2], [2, 2], [2, 0], [0, 0]]
    assert of.inside([1, 1], ring) and not of.inside([3, 1], ring)
