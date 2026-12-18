"""What OpenStreetMap says about the walk reaches the nav graph (scripts/nav_osm.py), for the viewer to price and say."""

import math
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "scripts"))
import build_graph as bg  # noqa: E402
import nav_osm  # noqa: E402

LAT0, LON0, R = bg.build_layout.LAT0, bg.build_layout.LON0, bg.build_layout.EARTH_R


def ll(x, y):
    return [LAT0 - math.degrees(y / R), LON0 + math.degrees(x / (R * math.cos(math.radians(LAT0))))]


def test_tags_come_from_osm_all_and_from_the_paths_file_where_it_has_no_such_way():
    ways = [{"id": 1, "highway": "footway", "nodes": [1, 2], "ring": [], "incline": "up"},
            {"id": 2, "highway": "footway", "nodes": [2, 3], "ring": [], "covered": "yes"}]
    every = [{"osm": "w1", "tags": {"highway": "footway", "surface": "dirt", "crossing:signals": "no", "name": "A Way"}},
             {"osm": "n2", "at": [1, 2], "tags": {"barrier": "kerb", "kerb": "raised"}},
             {"osm": "n3", "at": [1, 2], "tags": {"entrance": "yes", "wheelchair": "no"}},
             {"osm": "n4", "at": [1, 2], "tags": {"amenity": "bench"}}]
    way, node = nav_osm.facts(ways, every)
    assert way == {1: {"highway": "footway", "surface": "dirt", "crossing:signals": "no"}, 2: {"highway": "footway", "covered": "yes"}}
    assert node == {"osm/2": {"barrier": "kerb", "kerb": "raised"}}  # the exit carries its entrance's tags, not the walkway's end too


def test_steps_are_step_free_only_with_a_wheelchair_ramp_on_them():
    steps = {"highway": "steps"}
    assert nav_osm.ramped({**steps, "ramp:wheelchair": "yes"})
    assert not any(map(nav_osm.ramped, (steps, {**steps, "ramp": "yes"}, {**steps, "ramp:wheelchair": "separate"},
                                        {**steps, "ramp:wheelchair": "yes", "wheelchair": "no"})))


def test_outdoor_edges_name_their_way_and_nodes_keep_their_tags():
    ways = [{"id": 1, "highway": "footway", "nodes": [1, 2], "ring": [ll(0, 0), ll(0, 400)]},
            {"id": 2, "highway": "steps", "nodes": [2, 3], "ring": [ll(0, 400), ll(0, 600)]},
            {"id": 3, "highway": "steps", "nodes": [3, 4], "ring": [ll(0, 600), ll(0, 800)]}]
    way = {1: {"highway": "footway"}, 2: {"highway": "steps", "ramp:wheelchair": "yes"}, 3: {"highway": "steps", "step_count": "9"}}
    g, _, _ = bg.campus({}, {}, ways, {}, lambda x, z: 0.0, osm=(way, {"osm/2": {"kerb": "raised"}, "osm/99": {"kerb": "raised"}}))
    assert {(e["way"], e["accessible"]) for e in g["edges"]} == {(1, True), (2, True), (3, False)}
    assert {n["id"]: n["osm"] for n in g["nodes"] if "osm" in n} == {"osm/2": {"kerb": "raised"}}
    assert g["ways"] == way
