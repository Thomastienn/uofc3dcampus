"""The ways the nav graph adds between what the plans and OpenStreetMap draw: doors from other sources or read by eye, straight walks
over open floor and plazas, stairs drawn apart or shared by two buildings, rooms behind thick walls."""

import itertools
import json
import math
import sys
from pathlib import Path

import pytest
import shapely
from shapely import STRtree
from shapely.geometry import LineString, Point, Polygon
from test_build_graph import box, components, entry, space, two_buildings

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "scripts"))
import build_graph as bg  # noqa: E402
import nav_building  # noqa: E402
import nav_campus  # noqa: E402
import nav_entrances  # noqa: E402
import nav_geometry  # noqa: E402
import nav_links  # noqa: E402
import nav_plazas  # noqa: E402
import nav_shafts  # noqa: E402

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
    ([[shaft(0, 0, "a", "20Y")], [shaft(8, 4, "b", "120Y")], [shaft(0, 8, "c", "220Y")]], [("a", "b", 4), ("b", "c", 4)]),  # by number before over a floor
])
def test_which_stairs_of_two_floors_are_one(floors, joined):
    assert nav_shafts.shafts(floors) == joined


def test_the_elevator_car_next_to_one_is_another_car():
    assert nav_shafts.shafts([[shaft(0, 0, "a")], [shaft(4.3, 4, "b")]], flights=False) == []


def test_a_stair_or_elevator_two_buildings_share_goes_on_in_the_next():
    ys = {"A/F01": 0.0, "A/F02": 4.0, "B/F02": 4.3, "B/F03": 8.0}
    drawn = lambda kind, x, floor: (kind, Polygon(box(x, 0, x + 4, 4)), f"{floor}/{kind}{x}", floor)  # noqa: E731
    low, high = drawn("stair", 0, "A/F01"), drawn("stair", 1, "B/F02")
    assert nav_shafts.shared([low, high], ys, set(), set()) == [(low[2], high[2])]
    for other in (drawn("elevator", 1, "B/F02"), drawn("stair", 3, "B/F02"), drawn("stair", 1, "B/F03"), drawn("stair", 1, "A/F02")):
        assert nav_shafts.shared([low, other], ys, set(), set()) == []  # another kind, beside it, two storeys up, its own building's
    assert nav_shafts.shared([low, high], ys, {low[2]}, set()) == nav_shafts.shared([low, high], ys, set(), {high[2]}) == []
    graphs, ways, walks = two_buildings()
    for kind, step_free in (("stair", False), ("elevator", True)):
        two = [drawn(kind, 0, "A/F01"), drawn(kind, 1, "B/F02")]
        g, _, _ = bg.campus(graphs, ys, ways, {"A/F01": 1.0, "B/F02": 5.3}, lambda x, z: 1.0, shafts=two)
        assert [(e["from"], e["to"], e["kind"], e["meters"], e["rise"], e["accessible"]) for e in g["edges"] if "toBuildingId" in e] \
            == [(two[0][2], two[1][2], kind, 1.0, 4.3, step_free)]


def test_a_way_or_a_wall_between_two_buildings_read_by_eye(monkeypatch):
    ys = {"A/F01": 0.0, "B/F01": 0.0, "B/F02": 4.0}

    def links(**more):
        graphs, ways, walks = two_buildings()
        g, _, _ = bg.campus(graphs, ys, ways, ys, lambda x, z: 0.0, None, walks, **more)
        return [(e["from"], e["to"], e["meters"], e["accessible"]) for e in g["edges"] if e["kind"] == "building_link"]

    assert [li[:2] for li in links()] == [("A/F01/n1", "B/F01/n0")]
    assert not links(apart={frozenset(("A/F01", "B/F01")): Polygon(box(-1, -1, 10.5, 1))})
    monkeypatch.setitem(nav_campus.MANUAL, "links", [{"space": "A/F01/hall", "to": "B/F01", "way": [[9, 0], [31, 0]], "steps": True}])
    assert ("A/F01/j0", "B/F01/j1", 22.0, False) in links()  # along the way as read, its ends 1 m from the halls' nearest nodes


def test_a_way_between_two_buildings_is_straight_or_bends_where_the_floor_does():
    """B's hall leads on straight from A's, or turns south behind the wall between them: then the way goes through the opening."""
    ys = {"A/F01": 0.0, "B/F01": 0.3, "B/F02": 4.0}
    for turned in (False, True):
        graphs, ways, walks = two_buildings()
        if turned:
            graphs["B"]["nodes"][0]["point"] = [11.7, 8.0]
            walks["B/F01"] = (Polygon(box(10.7, -1, 12.7, 20)), Polygon(), Polygon())
        g, _, _ = bg.campus(graphs, ys, ways, ys, lambda x, z: 0.0, None, walks)
        node = {n["id"]: n["point"] for b in (g, *graphs.values()) for n in b["nodes"]}
        way = [(e["from"], e["to"], e["kind"], e.get("toBuildingId"), e.get("rise")) for e in g["edges"] if "osm/" not in e["from"] + e["to"]]
        assert all(e["meters"] == round(math.dist(node[e["from"]], node[e["to"]]), 2) for e in g["edges"] if e["kind"] == "building_link")
        if not turned:
            assert way == [("A/F01/n1", "B/F01/n0", "building_link", "B", 0.3)]
            assert not any(n["kind"] == "connector" for n in g["nodes"])
    assert way == [("A/F01/n1", "B/F01/j0", "building_link", "B", 0.3), ("B/F01/j0", "B/F01/n0", "walk", None, None)]
    assert 10.4 < node["B/F01/j0"][0] < 10.8 and [n["floorId"] for n in g["nodes"] if n["kind"] == "connector"] == ["B/F01"]


def test_a_stair_is_no_step_free_way_to_the_door_beyond_its_flight():
    """A stairwell between two halls, a flight across it from x 5 to 8; both have their door on its floor."""
    treads = [LineString([(x / 10, 0), (x / 10, 3)]) for x in range(50, 81, 3)]
    level = nav_shafts.landing(Polygon(box(2, 0, 12, 3)), treads, [(2, 1), (3, 0), (12, 1)])
    assert [level(q) for q in [(2, 1), (3, 0), (12, 1), (11, 3)]] == [True, True, False, False]
    assert nav_shafts.landing(Polygon(box(2, 0, 12, 3)), [], [(2, 1)])((12, 1))  # none drawn: not known to have steps
    f = {"id": "B/F01", "order": 1, "features": [{"kind": "stair_lines", "shapeIds": [str(i) for i in range(len(treads))]}],
         "primitives": [{"id": str(i), "commands": [["M", *t.coords[0]], ["L", *t.coords[1]]]} for i, t in enumerate(treads)],
         "spaces": [space("B/F01/c", "corridor", box(0, 0, 2, 20)), space("B/F01/c2", "corridor", box(12, 0, 14, 20)), space("B/F01/y", "stair", box(2, 0, 12, 3))]}
    g, _ = bg.build("B", {"floors": [f]}, entry({"floors": [f]}))
    assert sorted(e["accessible"] for e in g["edges"] if e["from"] == "B/F01/y") == [False, True]


def test_a_door_read_by_eye_opens_where_and_on_the_floor_it_says():
    doors, read = {"A": [(1.0, 1.0), (9.0, 9.0), (5.0, 1.0)]}, [{"at": [1.3, 1.0], "door": [2.0, 3.0], "floor": "B/F02"}, {"at": [9.0, 9.0], "floor": None}]
    nav_entrances.by_hand(doors, read)
    assert doors == {"A": [(5.0, 1.0)], "B": [(2.0, 3.0, "B/F02")]}
    tags, shut, public = nav_entrances.tagged([(Point(1.0, 1.0), {"wheelchair": "yes", "access": "private"})], read)
    assert tags[2.0, 3.0]["wheelchair"] == "yes" and (2.0, 3.0) in shut and not public


def test_a_door_is_public_by_its_tags_by_eye_or_as_the_nearest_to_a_mark_of_the_university():
    osm = [(Point(1, 1), {"access": "permissive"}), (Point(2, 2), {"entrance": "main"}), (Point(3, 3), {"entrance": "yes"}), (Point(4, 4), {"entrance": "main", "locked": "yes"})]
    assert nav_entrances.tagged(osm, [{"at": [9.0, 9.0], "floor": "A/F01", "public": True}])[2] == {(1, 1), (2, 2), (9.0, 9.0)}
    doors = {"A": [(0.004, 0.0), (6.0, 0.0, "A/F01")], "B": [(1.0, 0.0), (40.0, 0.0)]}
    assert nav_entrances.visited(doors, [(Point(2, 0), "01"), (Point(50, 0), None)], shut_at={(1.0, 0.0)}) == {(0.0, 0.0)}  # not the locked door, and none 10 m off


def test_a_door_read_by_eye_can_be_locked_and_then_no_mark_makes_it_public():
    read = [{"at": [1.0, 1.0], "floor": "A/FB1", "locked": True}]
    assert nav_entrances.tagged([], read) == ({}, {(1.0, 1.0)}, set())
    assert nav_entrances.visited({"A": [(1.0, 1.0, "A/FB1"), (40.0, 0.0)]}, [(Point(1, 1), "B1")], {(1.0, 1.0)}) == set()


def way_out(read=None, **osm):
    """A's exit edge and the walkway node it leads to; its floor stands 4 m over the drawn ground."""
    graphs, ways, _ = two_buildings()
    graphs["A"]["nodes"][-1]["osm"] = osm
    with pytest.MonkeyPatch.context() as m:
        m.setattr(nav_campus, "READ", {(-1, 0.0): read} if read else {})
        g, _, _ = bg.campus(graphs, {}, ways, {"A/F01": 4.0}, lambda x, z: 0.0)
    out = next(e for e in g["edges"] if e["from"] == "A/F01/x")
    return out, next(n for n in g["nodes"] if n["id"] == out["to"])


def test_a_door_onto_a_terrace_the_ground_lacks_is_level_where_it_was_read_to_be():
    out, foot = way_out()
    assert (out["rise"], out["accessible"], foot.get("y")) == (-4.0, False, None)
    out, foot = way_out({"at": [-1, 0.0], "floor": "A/F01", "rise": -0.2})
    assert (out["rise"], out["accessible"], foot["y"]) == (-0.2, True, 3.8)


def test_a_door_openstreetmap_says_a_wheelchair_gets_through_is_step_free():
    assert way_out(wheelchair="yes")[0]["accessible"] and not way_out(wheelchair="limited")[0]["accessible"]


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
    def exits(stair, *rooms):
        d = {"floors": [{"id": "B/F01", "order": 1, "spaces": [space("B/F01/c", "corridor", box(0, 0, 30, 2)), space("B/F01/y", "stair", stair), *rooms]}]}
        g, _ = bg.build("B", d, entry(d), [(5.0, 9.0)])
        kind = {n["id"]: n["kind"] for n in g["nodes"]}
        door = next(n for n in kind if kind[n] == "exit")
        return sorted(kind[e["to"] if e["from"] == door else e["from"]] for e in g["edges"] if door in (e["from"], e["to"]))
    assert exits(box(2, 5, 8, 9)) == ["corridor", "stair"]  # 3 m of wall between the stair and the hall
    assert exits(box(2, 2, 8, 9)) == ["stair"]  # the stair opens on the hall
    assert exits(box(2, 5, 8, 9), space("B/F01/r", "room", box(2, 2, 12, 5))) == ["stair"]  # it opens on a room of the hall


def test_a_link_ends_at_a_hall_it_leads_into_not_behind_the_wall_beside_it():
    """ENC floor B1 to ENB: the next hall, 8 cm off, has the nearer point of the graph."""
    halls = Polygon(box(0, 0, 10, 20)).union(Polygon(box(10.08, 0, 20, 20)))
    beside, along = {"point": [10.5, 3]}, {"point": [5, 8]}
    walk, joint = (halls, Polygon(), Polygon()), Polygon(box(8, -1, 9.5, 1))
    assert nav_links.reach([beside, along], walk, Point(9, 0), joint) is along
    assert nav_links.reach([beside], walk, Point(9, 0), joint) is beside


def test_every_line_the_university_maps_from_one_building_into_the_next_has_a_way_there():
    """A hall its plan numbers as a stair (PF 124Y) joined nothing, and the walker met a wall."""
    data = Path(__file__).resolve().parent.parent / "data"

    def read(name):
        return json.loads((data / name).read_text())
    layout, floors, levels = read("layout.json")["buildings"], {}, {}
    for b in (b for b in read("campus.json")["buildings"] if layout.get(b["id"], {}).get("status") == "placed"):
        xf = layout[b["id"]]["floors"]
        for f in (f for f in nav_building.by_hand(read(b["file"]), xf)["floors"] if f["id"] in xf):
            floors[f["id"]] = walk = bg.areas(f, xf[f["id"]])
            levels.setdefault(f["level"], []).append((f["id"], shapely.union_all(walk)))
    other = {frozenset(f.split("/")[0] for f in p) for p in nav_links.UNEVEN}  # the line goes on at another floor of the next one
    crossed, missing = 0, set()
    for r in read("ref/indoor_routes.json")["routes"]:
        line = LineString(r["line"])
        # each floor the line runs in for 2 m or more: a line along the wall between two buildings is drawn up to 1 m off
        runs = [(f, line.project(Point(g.coords[0])), line.project(Point(g.coords[-1]))) for f, whole in levels.get(r["floor"], ()) if whole.intersects(line)
                for g in getattr(line.intersection(whole), "geoms", [line.intersection(whole)]) if g.length >= 2]
        for (a, _, end), (b, start, _) in itertools.permutations(runs, 2):
            pair = frozenset((a.split("/")[0], b.split("/")[0]))
            if len(pair) < 2 or abs(start - end) > nav_links.JOINT or pair in other:
                continue
            crossed += 1
            at = line.interpolate((start + end) / 2)
            by_eye = any({t["space"].rsplit("/", 1)[0], t["to"]} == {a, b} and LineString([*t["way"], t["way"][0]]).distance(at) < 4 for t in nav_building.MANUAL["links"])
            if not by_eye and not any(q.distance(at) < 4 for _, q in nav_links.joints(floors[a], floors[b], nav_links.GAPS.get(frozenset((a, b)), nav_links.JOINT))):
                missing.add((a, b, round(at.x), round(at.y)))
    assert crossed > 20 and not missing, missing
