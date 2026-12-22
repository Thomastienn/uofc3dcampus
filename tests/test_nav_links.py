"""The ways the nav graph adds between what the plans and OpenStreetMap draw: doors from other sources, straight walks over open
floor and plazas, stairs drawn apart, rooms behind thick walls."""

import math
import sys
from pathlib import Path

import pytest
from shapely import STRtree
from shapely.geometry import LineString, Point, Polygon
from test_build_graph import box, components, entry, space, two_buildings

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "scripts"))
import build_graph as bg  # noqa: E402
import nav_building  # noqa: E402
import nav_campus  # noqa: E402
import nav_entrances  # noqa: E402
import nav_geometry  # noqa: E402
import nav_plazas  # noqa: E402

SQUARE = Polygon(box(0, 0, 40, 40))
ALONG = [(0, 0), (40, 0), (40, 40), (0, 40)]  # its corners, walked along three of its sides
SIDES = [(0, 1, 40.0), (1, 2, 40.0), (2, 3, 40.0)]


def test_open_floor_is_crossed_straight_where_the_walk_round_it_is_long():
    assert (0, 2) in nav_geometry.cuts(SQUARE.buffer(1), ALONG, SIDES)


def test_no_straight_walk_through_a_wall_or_where_the_links_are_as_short():
    wall = SQUARE.buffer(1).difference(LineString([(0, 40), (40, 0)]).buffer(0.1))
    assert (0, 2) not in nav_geometry.cuts(wall, ALONG, SIDES)
    line = [(0, 5), (10, 5), (20, 5)]
    assert nav_geometry.cuts(SQUARE, line, [(0, 1, 10.0), (1, 2, 10.0)]) == []


def outlines():
    """A at x 0-20 and B at x 30-50, each with floor 01."""
    return {"A/F01": (Polygon(box(0, 0, 20, 20)), "01"), "B/F01": (Polygon(box(30, 0, 50, 20)), "01")}


def test_a_door_only_the_university_maps_goes_to_the_nearest_building():
    doors = [(Point(21, 10), None), (Point(29, 10), "1"), (Point(100, 100), None)]
    assert nav_entrances.assign(doors, [], outlines()) == {"A": [(21.0, 10.0, None)], "B": [(29.0, 10.0, "B/F01")]}


def test_a_door_two_sources_map_is_one_door():
    assert nav_entrances.assign([(Point(21, 10), None)], [Point(22, 12)], outlines()) == {}
    assert nav_entrances.assign([(Point(21, 10), None), (Point(21, 12), None)], [], outlines()) == {"A": [(21.0, 10.0, None)]}


def test_a_door_that_names_another_floor_is_not_put_on_this_one():
    assert nav_entrances.assign([(Point(21, 10), "02")], [], outlines()) == {}


def shaft(x, y, name, number="", side=4):
    return Polygon(box(x, 0, x + side, side)), name, y, number


@pytest.mark.parametrize("floors, joined", [
    ([[shaft(0, 0, "a")], [shaft(1, 4, "b")]], [("a", "b", 4)]),  # drawn on each other
    ([[shaft(0, 0, "a")], [shaft(50, 2, "mezzanine")], [shaft(0, 4, "b")]], [("a", "b", 4)]),  # stepped over
    ([[shaft(0, 0, "a")], [shaft(4.3, 4, "b")]], [("a", "b", 4)]),  # flights side by side
    ([[shaft(0, 0, "a", "28Y")], [shaft(8, 4, "b", "128Y")]], [("a", "b", 4)]),  # same number, drawn apart
    ([[shaft(0, 0, "a", "28Y")], [shaft(8, 4, "b", "130Y")]], []),
    ([[shaft(0, 0, "a")], [shaft(0, 4, "b"), shaft(4.3, 4, "its neighbour")]], [("a", "b", 4)]),
    ([[shaft(0, 0, "a", "28Y")], [shaft(20, 4, "b", "128Y")]], []),  # too far to be one
])
def test_which_stairs_of_two_floors_are_one(floors, joined):
    assert nav_building.shafts(floors) == joined


def test_the_elevator_car_next_to_one_is_another_car():
    assert nav_building.shafts([[shaft(0, 0, "a")], [shaft(4.3, 4, "b")]], flights=False) == []


def test_a_room_behind_a_thick_wall_gets_a_guessed_door():
    def rooms(gap):
        d = {"floors": [{"id": "B/F01", "order": 1, "spaces": [
            space("B/F01/c", "corridor", box(0, 0, 30, 2)), space("B/F01/r", "room", box(0, 2 + gap, 10, 9))]}]}
        return bg.build("B", d, entry(d))
    g, lonely = rooms(1.5)
    assert not lonely and len(components(g)) == 1
    assert [n["guess"] for n in g["nodes"] if n["kind"] == "door"] == [True]
    assert rooms(4)[1] == ["B/F01/r"]  # too far for a wall: still told as cut off


def plaza(*holes, doors=None):
    """A 40 m plaza with a walkway along three sides, and what crosses it."""
    g = nav_building.Graph()
    for i, p in enumerate(ALONG):
        g.node("outdoor", p, "outdoor", nid=f"osm/{i}")
    for i, j, _ in SIDES:
        g.edge(f"osm/{i}", f"osm/{j}")
    floor = SQUARE
    for h in holes:
        floor = floor.difference(h)
    doors, new = doors or {}, []

    def edge(a, b, **facts):
        ends = [doors.get(v) or g.nodes[g.ids[v]]["point"] for v in (a, b)]
        new.append((*ends, facts))
        if a not in doors and b not in doors:
            g.edge(a, b, **facts)
    nav_plazas.cross(g, floor, [(SQUARE, 7, {})], doors, set(), edge)
    return new


def test_a_plaza_is_crossed_straight_and_around_the_grass():
    new = plaza()
    assert any({tuple(a), tuple(b)} == {(0, 0), (40, 40)} for a, b, _ in new)
    assert all(facts == {"way": 7, "cut": True} for *_, facts in new)
    grass = Polygon(box(10, 10, 30, 30))
    round_it = plaza(grass)
    assert round_it and all(LineString([a, b]).intersection(grass).length < 0.01 for a, b, _ in round_it)


def test_a_building_osm_maps_blocks_a_plaza_whether_or_not_it_has_plans():
    area = lambda n, t, *box_: {"osm": n, "tags": t, "line": [*box(*box_), box(*box_)[0]]}  # noqa: E731
    found = [area("w1", {"highway": "pedestrian"}, 0, 0, 40, 40), area("w2", {"building": "university"}, 10, 10, 30, 30), area("w3", {"building": "roof"}, 0, 0, 5, 5)]
    houses = nav_plazas.houses(found, lambda line: line)
    assert [h.bounds for h in houses] == [(10, 10, 30, 30)]
    floor, _ = nav_plazas.plazas(found, lambda line: line, houses)
    assert floor.distance(Point(20, 20)) > 5 and floor.contains(Point(3, 3))


def test_a_door_beside_a_plaza_opens_onto_it():
    new = plaza(doors={"B/F01/n1": (-1.0, 20.0)})
    assert any((-1.0, 20.0) in (tuple(a), tuple(b)) for a, b, _ in new)


def test_a_guessed_exit_goes_once_the_building_is_reached_from_the_next():
    graphs, ways, walks = two_buildings()
    graphs["A"]["nodes"][-1]["guess"] = True
    ys = {"A/F01": 0.0, "B/F01": 0.3, "B/F02": 4.0}
    g, _, exits = bg.campus(graphs, ys, ways, ys, lambda x, z: 0.0, None, walks)
    assert exits == 0 and any(e["kind"] == "building_link" for e in g["edges"])
    assert [n["id"] for n in graphs["A"]["nodes"]] == ["A/F01/n0", "A/F01/n1"] and len(graphs["A"]["edges"]) == 1
    graphs, ways, walks = two_buildings()
    graphs["A"]["nodes"][-1]["guess"] = True
    assert bg.campus(graphs, ys, ways, ys, lambda x, z: 0.0, None, {})[2] == 1  # its only way in: kept


def links(solid):
    """What a door at (0, 0) is joined to, of a walkway 4 m west and one 6 m east that lead nowhere near each other."""
    nodes = [Point(-4, 0), Point(6, 0)]
    return nav_campus.door_links(Point(0, 0), nodes, nodes, STRtree(nodes), STRtree(solid), lambda i, j: 0 if i == j else math.inf)


def test_a_door_leads_to_the_walkways_on_both_sides_but_not_through_a_wall():
    assert links([]) == [0, 1]
    assert links([Polygon(box(-3, -9, -2, 9))]) == [1]
    assert links([Polygon(box(-3, -9, -2, 9)), Polygon(box(2, -9, 3, 9))]) == [0]  # walled in on every side: the nearest, as no better is known


def test_a_door_into_a_stairwell_drawn_with_no_way_to_the_hall_also_joins_the_hall():
    def exits(stair):
        d = {"floors": [{"id": "B/F01", "order": 1, "spaces": [space("B/F01/c", "corridor", box(0, 0, 30, 2)), space("B/F01/y", "stair", stair)]}]}
        g, _ = bg.build("B", d, entry(d), [(5.0, 9.0)])
        kind = {n["id"]: n["kind"] for n in g["nodes"]}
        door = next(n for n in kind if kind[n] == "exit")
        return sorted(kind[e["to"] if e["from"] == door else e["from"]] for e in g["edges"] if door in (e["from"], e["to"]))
    assert exits(box(2, 5, 8, 9)) == ["corridor", "stair"]  # 3 m of wall between the stair and the hall
    assert exits(box(2, 2, 8, 9)) == ["stair"]  # the stair opens on the hall
