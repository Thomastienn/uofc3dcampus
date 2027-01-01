import math
import sys
from collections import Counter, defaultdict
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "scripts"))
import build_graph as bg  # noqa: E402
import nav_axis  # noqa: E402
import nav_building  # noqa: E402
import nav_campus  # noqa: E402
import nav_entrances  # noqa: E402
import nav_geometry  # noqa: E402
import nav_links  # noqa: E402
import shapely  # noqa: E402
import terrain  # noqa: E402
from shapely.geometry import LineString, Point, Polygon  # noqa: E402


def box(x0, y0, x1, y1):
    return [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]


def space(sid, kind, ring):
    return {"id": sid, "label": sid, "kind": kind, "polygon": ring}


def floor(fid, order, extra=()):
    """L-shaped corridor, a room on it, an office reached only through that room, a stair."""
    return {"id": fid, "order": order, "spaces": [
        space(f"{fid}/c1", "corridor", box(0, 0, 30, 2)),
        space(f"{fid}/c2", "corridor", box(28, 2, 30, 20)),  # shares the wall y=2 with c1
        space(f"{fid}/room", "room", box(0, 2, 10, 8)),
        space(f"{fid}/office", "room", box(0, 8, 10, 12)),  # touches the room, not a corridor
        space(f"{fid}/stair", "stair", box(30, 10, 34, 16)),
        *extra,
    ]}


def entry(d):
    """Layout entry: every floor at the page origin, STOREY per order step above floor 01."""
    return {"floors": {f["id"]: {"mpp": 1.0, "origin": [0.0, 0.0], "y": 4.0 * (f["order"] - 1)} for f in d["floors"]}}


def components(g):
    adj = defaultdict(set)
    for e in g["edges"]:
        adj[e["from"]].add(e["to"]), adj[e["to"]].add(e["from"])
    seen, comps = set(), []
    for n in g["nodes"]:
        if n["id"] in seen:
            continue
        stack, size = [n["id"]], 0
        seen.add(n["id"])
        while stack:
            size += 1
            for w in adj[stack.pop()] - seen:
                seen.add(w), stack.append(w)
        comps.append(size)
    return comps


def test_rooms_stairs_and_floors_all_connect():
    d = {"floors": [floor("B/F01", 1), floor("B/F02", 2, [space("B/F02/far", "room", box(50, 50, 60, 60))])]}
    g, lonely = bg.build("B", d, entry(d))
    assert lonely == ["B/F02/far"]  # touches nothing: reported, not silently linked
    assert sorted(components(g)) == [1, len(g["nodes"]) - 1]
    stairs = [e for e in g["edges"] if e["kind"] == "stair"]
    assert [(e["from"], e["to"], e["accessible"], e["rise"]) for e in stairs] == [("B/F01/stair", "B/F02/stair", False, 4.0)]
    assert stairs[0]["meters"] == 0  # one shaft straight up: no horizontal length
    # the office gets its door on the wall it shares with the room (y = 8), not on a corridor
    office = next(e["to"] for e in g["edges"] if e["from"] == "B/F01/office")
    door = next(n for n in g["nodes"] if n["id"] == office)
    assert door["kind"] == "door" and abs(door["point"][1] - 8) < 0.01 and "rot" not in door  # a 10 m opening: open floor, no leaf


def test_corridor_centreline_stays_inside():
    part = bg.Polygon(box(0, 0, 30, 2)).union(bg.Polygon(box(28, 0, 30, 20)))
    segs = nav_axis.axis(part)
    assert segs
    for p, q in segs:
        assert part.contains(nav_geometry.LineString([p, q]))
    ys = [p[1] for p, q in segs if p[0] < 20]
    assert all(abs(y - 1) < 0.3 for y in ys)  # middle of the 2 m corridor, within the simplify tolerance


def two_buildings():
    """Building A (floor F01, an exit at x -1) and B (F01, F02) along z = 0, their corridors (walks: a wall at x 10.6
    between A's and B's), and a walkway at x -5 plus a stub."""
    def node(nid, x, kind="corridor"):
        return {"id": nid, "floorId": nid.rsplit("/", 1)[0], "point": [x, 0.0], "kind": kind}

    def walk(a, b):
        return {"from": a, "to": b, "kind": "walk", "meters": 1, "accessible": True}

    graphs = {
        "A": {"nodes": [node("A/F01/n0", 0), node("A/F01/n1", 10), node("A/F01/x", -1, "exit")],
              "edges": [walk("A/F01/n0", "A/F01/n1"), walk("A/F01/n0", "A/F01/x")]},
        "B": {"nodes": [node("B/F01/n0", 13), node("B/F01/n1", 30), node("B/F02/n0", 11)],
              "edges": [walk("B/F01/n0", "B/F01/n1")]},
    }
    lat0, lon0, r = bg.build_layout.LAT0, bg.build_layout.LON0, bg.build_layout.EARTH_R
    ll = lambda x, y: [lat0 - math.degrees(y / r), lon0 + math.degrees(x / (r * math.cos(math.radians(lat0))))]
    ways = [{"id": 1, "highway": "footway", "nodes": [10, 11], "ring": [ll(-5, 0), ll(-5, 2 * nav_campus.OUT_MIN * nav_campus.OUT_SEG)]},
            {"id": 2, "highway": "footway", "nodes": [20, 21], "ring": [ll(-2, 0), ll(-2, 5)]}]  # stub: dropped
    walks = {f: (bg.Polygon(box(x0, -1, x1, 1)), bg.Polygon(), bg.Polygon()) for f, x0, x1 in
             (("A/F01", -1, 10.5), ("B/F01", 10.7, 31), ("B/F02", 10.7, 31))}
    return graphs, ways, walks


def test_campus_joins_buildings_on_one_storey_and_exits_to_walkways():
    graphs, ways, walks = two_buildings()
    ys = {"A/F01": 0.0, "B/F01": 0.3, "B/F02": 4.0}  # B/F02 n0 is closest to A's dead end, but a storey up
    g, snapped, exits = bg.campus(graphs, ys, ways, ys, lambda x, z: 0.0, None, walks)  # both buildings on flat ground at 0
    links = [(e["from"], e["to"], e["toBuildingId"], e["rise"], e["accessible"]) for e in g["edges"] if e["kind"] == "building_link"]
    assert links == [("A/F01/n1", "B/F01/n0", "B", 0.3, True)]
    assert (snapped, exits) == (1, 1)
    out = [e for e in g["edges"] if e["from"] == "A/F01/x"]
    assert len(out) == 1 and abs(out[0]["meters"] - 4) < 0.05  # past the nearer stub, to the walkway's first node
    assert (out[0]["rise"], out[0]["accessible"]) == (0.0, True)
    assert sum(e["kind"] == "walk" for e in g["edges"]) == 2 * nav_campus.OUT_MIN + 1  # the walkway in OUT_SEG edges, plus the exit


def test_stairs_skip_a_floor_without_stairs():
    mezz = {"id": "B/FM1", "order": 2, "spaces": [space("B/FM1/c", "corridor", box(0, 0, 30, 2))]}
    d = {"floors": [floor("B/F01", 1), mezz, floor("B/F02", 3)]}
    g, _ = bg.build("B", d, entry(d))
    stairs = [(e["from"], e["to"], e["rise"]) for e in g["edges"] if e["kind"] == "stair"]
    assert stairs == [("B/F01/stair", "B/F02/stair", 8.0)]  # two storeys of rise


def test_floor_without_corridors_is_entered_by_its_stair():
    """A basement lobby with no corridor: the lobby opens off the stair, the office off the lobby."""
    base = {"id": "B/FB1", "order": -1, "spaces": [
        space("B/FB1/stair", "stair", box(30, 10, 34, 16)),
        space("B/FB1/lobby", "room", box(10, 8, 30, 18)),
        space("B/FB1/office", "room", box(0, 8, 10, 12))]}
    d = {"floors": [base, floor("B/F01", 1)]}
    g, lonely = bg.build("B", d, entry(d))
    assert lonely == [] and len(components(g)) == 1


def test_every_touching_room_pair_is_linked_through_the_room():
    """The room has a corridor door and also opens into the office; that edge is flagged `room`, at its true length."""
    d = {"floors": [floor("B/F01", 1)]}
    g, _ = bg.build("B", d, entry(d))
    doors = defaultdict(set)
    for e in g["edges"]:
        doors[e["to"]].add(e["from"])
    shared = [d for d, ends in doors.items() if ends == {"B/F01/room", "B/F01/office"}]
    assert len(shared) == 1
    e = next(e for e in g["edges"] if e["from"] == "B/F01/office" and e["to"] == shared[0])
    assert e["room"] and abs(e["meters"] - 2) < 0.01  # office centre (5, 10) to door (5, 8)
    assert sum(e.get("room", False) for e in g["edges"]) == 2  # only the room-office pair; corridor doors are not


def test_dead_end_island_gets_a_door_to_its_neighbour():
    """A corridor with one room, no stair, no exit: the room opens into the office next door, which is reachable."""
    f = floor("B/F02", 2, [space("B/F02/c3", "corridor", box(-20, 16, 20, 18)),  # far corridor, no stair
                           space("B/F02/east", "room", box(0, 12, 10, 16))])  # on c3, shares y=12 with the office
    d = {"floors": [floor("B/F01", 1), f]}
    g, lonely = bg.build("B", d, entry(d))
    assert len(components(g)) == 1 and lonely == []


def test_exits_on_the_floor_at_ground_height():
    d = {"floors": [floor("B/FB1", -1), floor("B/FG1", 0), floor("B/F01", 1)]}
    e = {"floors": {"B/FB1": {"mpp": 1.0, "origin": [0.0, 0.0], "y": -4.0},
                    "B/FG1": {"mpp": 1.0, "origin": [0.0, 0.0], "y": 0.0},
                    "B/F01": {"mpp": 1.0, "origin": [0.0, 0.0], "y": 4.0}}}
    g, _ = bg.build("B", d, e)
    assert {n["floorId"] for n in g["nodes"] if n["kind"] == "exit"} == {"B/FG1"}


def test_a_door_that_only_lets_people_out_leads_from_its_own_space_and_is_no_way_in():
    """A way out on the gym's far wall leads from the gym, one at the corridor's end from the corridor, and one nowhere near is
    left out. They replace no way in: the guessed exits stay, but for one at a way out."""
    d = {"floors": [floor("B/F01", 1, [space("B/F01/gym", "room", box(-20, 0, 0, 10))])]}
    g, _ = bg.build("B", d, entry(d), outs=[(-20.0, 5.0, "emergency"), (29.0, 20.0, "exit"), (7.0, -20.0, "exit")])
    at = {n["id"]: n for n in g["nodes"]}
    way = {at[e[a]]["out"]: at[e[b]] for e in g["edges"] for a, b in (("from", "to"), ("to", "from")) if "out" in at[e[a]]}
    assert way["emergency"].get("spaceId") == "B/F01/gym" and way["exit"]["kind"] == "corridor" and len(way) == 2
    ins = [n["point"] for n in g["nodes"] if n["kind"] == "exit" and "out" not in n]
    assert ins and all(math.dist(p, (29, 20)) > nav_building.SAME_DOOR for p in ins)


def test_an_entrance_off_the_footprint_belongs_to_the_building_whose_corridor_reaches_it():
    rims = {"A": Polygon(box(0, 0, 10, 10)).exterior, "B": Polygon(box(22, 0, 32, 10)).exterior}
    points = [Point(11, 5), Point(16, 5), Point(16, 9), Point(19.5, 5)]  # at A; off A on its corridor; off A, no corridor; on A's corridor but at B
    assert nav_entrances.doors_of("A", points, rims, Polygon(box(8, 4, 20, 6))) == [0, 1]
    assert nav_entrances.doors_of("C", points, rims, Polygon()) == []


def test_measured_building_doors_open_on_the_floor_nearest_the_ground():
    """Floor 01 measured at 6 m: a door on 2.2 m ground is a B1 door; one on 10 m ground fits no floor: stays on 01."""
    d = {"floors": [floor("B/FB1", -1), floor("B/F01", 1)]}
    world = {"B/FB1": 2.0, "B/F01": 6.0}
    g, _ = bg.build("B", d, entry(d), [(0.0, -1.0), (31.0, 19.0)], (world, lambda x, z: 2.2 if x < 15 else 10.0))
    assert [n["floorId"] for n in g["nodes"] if n["kind"] == "exit"] == ["B/FB1", "B/F01"]


def test_doors_only_where_the_plan_draws_no_wall():
    """Rooms drawn 0.2 m off the corridor (a wall); one reaches it over 1 m (the plan's door), one never does."""
    f = {"id": "B/F01", "order": 1, "spaces": [
        space("B/F01/c", "corridor", box(0, 0, 30, 2)),
        space("B/F01/door", "room", [[0, 2.2], [4, 2.2], [4, 2], [5, 2], [5, 2.2], [10, 2.2], [10, 8], [0, 8]]),
        space("B/F01/walled", "room", box(20, 2.2, 30, 8))]}
    d = {"floors": [f]}
    g, lonely = bg.build("B", d, entry(d))
    assert lonely == []
    doors = {e["from"]: next(n for n in g["nodes"] if n["id"] == e["to"]) for e in g["edges"] if e["from"].endswith(("door", "walled"))}
    drawn, guess = doors["B/F01/door"], doors["B/F01/walled"]
    assert abs(drawn["point"][0] - 4.5) < 0.01 and abs(drawn["point"][1] - 2) < 0.01 and "rot" in drawn
    # faces the corridor (-z, north of the room): local +z = (sin rot, cos rot)
    assert abs(math.sin(drawn["rot"])) < 0.01 and math.cos(drawn["rot"]) < 0
    assert "rot" not in guess  # routable, but no door leaf where the plan draws a wall


def leaves(spaces, **more):
    """(x, z, width cut to 0.1 m) of the door leaves of a one-floor building of (kind, ring) spaces. Widths run OPEN up each jamb."""
    d = {"floors": [{"id": "B/F01", "order": 1, "spaces": [space(f"B/F01/{i}", k, r) | (more if k == "stair" else {}) for i, (k, r) in enumerate(spaces)]}]}
    g, _ = bg.build("B", d, entry(d))
    return sorted((n["point"][0], n["point"][1], int(n["w"] * 10) / 10) for n in g["nodes"] if n["kind"] == "door" and "rot" in n)


def test_door_leaf_only_in_a_break_of_a_wall():
    """A room open to the corridor but for two notches 1.5 m apart: columns (0.4 m thick) leave open floor, no leaf;
    wall piers (0.15 m) make each opening a doorway. A room open wider than a door has none either."""
    def notched(depth):
        return [("corridor", box(0, 0, 30, 2)), ("room", box(20, 2, 23, 5)),
                ("room", [[0, 2], [1.5, 2], [1.5, 2 + depth], [2, 2 + depth], [2, 2], [3.5, 2],
                          [3.5, 2 + depth], [4, 2 + depth], [4, 2], [6, 2], [6, 8], [0, 8]])]
    assert leaves(notched(0.4)) == []
    assert leaves(notched(0.15)) == [(0.75, 2.0, 1.5), (2.75, 2.0, 1.5), (5.0, 2.0, 2.0)]


def test_side_corridor_mouth_is_not_a_door():
    """A side corridor 1.5 m wide between two rooms, drawn as its own piece: its full width on the main corridor is a
    seam, not a door, though the rooms' walls end there. Door frames 0.1 m in from both walls make it one."""
    around = [("corridor", box(0, 0, 30, 2)), ("room", box(0, 2.1, 9.9, 8)), ("room", box(11.6, 2.1, 20, 8))]
    assert leaves([*around, ("corridor", box(10, 2, 11.5, 10))]) == []
    framed = [[10.1, 2], [11.4, 2], [11.4, 2.05], [11.5, 2.05], [11.5, 10], [10, 10], [10, 2.05], [10.1, 2.05]]
    assert leaves([*around, ("corridor", framed)]) == [(10.75, 2.0, 1.3)]


def test_door_through_a_thick_short_wall_gets_a_leaf():
    """A small room behind a 0.4 m wall, its door a 1 m break in it: the wall beside the door is as stubby as a column,
    but no floor goes on behind it."""
    room = [[1.2, 2.4], [2, 2.4], [2, 2], [3, 2], [3, 2.4], [3.8, 2.4], [3.8, 6], [1.2, 6]]
    assert leaves([("corridor", box(0, 0, 30, 2)), ("room", room)]) == [(2.5, 2.0, 1.0)]


def test_open_stair_has_no_door_a_stairwell_does():
    """A flight open onto the corridor at its full width has no door; a stairwell behind a wall, entered through a
    door-wide break in it, has one."""
    c = ("corridor", box(0, 0, 30, 2))
    assert leaves([c, ("stair", box(5, 2, 6.5, 8))]) == []
    well = [[5, 2.1], [6, 2.1], [6, 2], [7, 2], [7, 2.1], [8, 2.1], [8, 8], [5, 8]]
    assert leaves([c, ("stair", well)]) == [(6.5, 2.0, 1.0)]
    assert leaves([c, ("stair", well)], open=True) == []  # between rails (data/plan_manual.json)
    assert leaves([c, ("stair", box(5, 2, 6.1, 8)), ("room", box(0, 2.1, 4.9, 8)), ("room", box(6.2, 2.1, 9, 8))]) == [(5.55, 2.0, 1.1)]


def test_doors_on_both_sides_of_a_column_in_the_wall():
    """MS 205: two 1 m doorways with 1 m of wall (0.1 m) between them, a 0.5 m column in the middle of that wall."""
    room = [[0, 2.1], [2, 2.1], [2, 2], [3, 2], [3, 2.1], [3.3, 2.1], [3.3, 2.6], [3.8, 2.6], [3.8, 2.1], [4, 2.1], [4, 2], [5, 2], [5, 2.1], [8, 2.1], [8, 8], [0, 8]]
    assert leaves([("corridor", box(0, 0, 30, 2)), ("room", room)]) == [(2.5, 2.0, 1.0), (4.5, 2.0, 1.0)]


def test_a_room_inside_a_ring_corridor_keeps_its_door():
    """MS floor 5: a room in the hole of a corridor drawn as one shape of two rings, its door the 1 m where it meets the hole."""
    path = lambda r: [["M", *r[0]], *(["L", *q] for q in r[1:]), ["Z"]]  # noqa: E731
    outer, hole = box(0, 0, 20, 12), box(3, 3, 17, 9)
    f = {"id": "B/F01", "order": 1, "primitives": [{"id": "p", "commands": path(outer) + path(hole)}], "spaces": [
        {**space("B/F01/c", "corridor", outer), "shapeIds": ["p"]},
        space("B/F01/r", "room", [[3.2, 3.2], [8, 3.2], [8, 3], [9, 3], [9, 3.2], [16.8, 3.2], [16.8, 8.8], [3.2, 8.8]])]}
    d = {"floors": [f]}
    g, _ = bg.build("B", d, entry(d))
    assert [(n["point"], "rot" in n) for n in g["nodes"] if n["kind"] == "door"] == [([8.5, 3.0], True)]


def test_rooms_side_by_side_with_no_wall_between_have_no_door_where_they_meet():
    """Two rooms drawn edge to edge (one open floor), both open to the corridor: the 1.5 m of each on the corridor ends at
    their seam on one side, at more floor, so neither is a doorway."""
    assert leaves([("corridor", box(0, 0, 30, 2)), ("room", box(5, 2, 6.5, 8)), ("room", box(6.5, 2, 8, 8))]) == []


def corridor_steps(lines):
    """Walk edges along the B/F01 corridor (y < 2) that are not step-free, with `lines` (x0, y0, x1, y1) on the stair layer."""
    f = floor("B/F01", 1)
    f["features"] = [{"kind": "stair_lines", "shapeIds": [f"t{i}" for i in range(len(lines))]}]
    f["primitives"] = [{"id": f"t{i}", "commands": [["M", x0, y0], ["L", x1, y1]]} for i, (x0, y0, x1, y1) in enumerate(lines)]
    d = {"floors": [f]}
    g, _ = bg.build("B", d, entry(d))
    pt = {n["id"]: n["point"] for n in g["nodes"]}
    walk = [e for e in g["edges"] if e["kind"] == "walk" and pt[e["from"]][1] < 2 and pt[e["to"]][1] < 2]
    return [(pt[e["from"]][0], pt[e["to"]][0]) for e in walk if not e["accessible"]]


def test_tread_sets_in_a_corridor_are_steps():
    steps = corridor_steps([(x, 0.2, x, 1.8) for x in (15, 15.3, 15.6)])
    assert len(steps) >= 1 and all(min(a, b) <= 15.6 and max(a, b) >= 15 for a, b in steps)


def test_ramp_ends_and_rails_in_a_corridor_stay_step_free():
    # a ramp's two end lines 5 m apart, and a rail pair along it 0.3 m apart (long, so not treads)
    assert corridor_steps([(10, 0.2, 10, 1.8), (15, 0.2, 15, 1.8), (9, 1.5, 16, 1.5), (9, 1.8, 16, 1.8)]) == []
    assert nav_geometry.step_lines([LineString([(0, 0), (8, 0)]), LineString([(0, 0.3), (8, 0.3)]), LineString([(0, 0.6), (8, 0.6)])]) == []
    assert len(nav_geometry.step_lines([LineString([(0, y), (8, y)]) for y in (0, 0.3, 0.6, 0.9)])) == 4


def test_check_names_inputs_changed_in_content_not_timestamps(tmp_path, monkeypatch):
    """--check: a touched file is not stale; changed content, a missing output or no stamp are, by name."""
    import json, os
    (tmp_path / "graph").mkdir()
    (tmp_path / "layout.json").write_text(json.dumps({"buildings": {"AA": {}}}))
    (tmp_path / "campus.json").write_text(json.dumps({"buildings": [{"id": "AA", "file": "AA.json"}]}))
    (tmp_path / "AA.json").write_text("{}")
    for f in ("AA", "campus"):
        (tmp_path / "graph" / f"{f}.json").write_text("{}")
    monkeypatch.setattr(bg, "DATA", tmp_path)
    monkeypatch.setattr(bg, "STAMP", tmp_path / "graph" / "inputs.json")
    assert bg.stale() == ["no build stamp"]
    bg.STAMP.write_text(json.dumps(bg.input_hashes()))
    assert bg.stale() == []
    os.utime(tmp_path / "AA.json", (1e9, 2e9))  # touched, same bytes
    assert bg.stale() == []
    (tmp_path / "AA.json").write_text('{"floors": []}')
    (tmp_path / "graph" / "campus.json").unlink()
    assert bg.stale() == ["AA.json", "graph/campus.json missing"]


def test_ci_keys_its_kept_graph_on_every_input():
    """An input left out of the key brings back a graph --check calls stale, and the build of a data refresh fails."""
    import re
    from fnmatch import fnmatchcase
    keyed = re.search(r"hashFiles\((.*?)\)", (bg.ROOT / ".github/actions/setup/action.yml").read_text()).group(1)
    names = [p.rsplit("/", 1)[-1] for p in re.findall(r"'([^']+)'", keyed)]
    assert [f for f in bg.input_hashes() if not any(fnmatchcase(f, n) for n in names)] == []


def test_links_and_exits_climbing_past_flat_record_the_rise_and_are_not_step_free():
    """Same storey on paper, but B stands 4.6 m higher (ICT-ES): the link stays, with its rise, and is not step-free;
    A's exit is 2 m above the walkway's ground. A confirmed ramp keeps an edge step-free."""
    graphs, ways, walks = two_buildings()
    ys = {"A/F01": 0.0, "B/F01": 0.0, "B/F02": 4.0}
    world = {"A/F01": 2.0, "B/F01": 6.6, "B/F02": 10.6}
    g, _, _ = bg.campus(graphs, ys, ways, world, lambda x, z: 0.0, None, walks)
    link = next(e for e in g["edges"] if e["kind"] == "building_link")
    assert (link["from"], link["to"], link["rise"], link["accessible"]) == ("A/F01/n1", "B/F01/n0", 4.6, False)
    out = next(e for e in g["edges"] if e["from"] == "A/F01/x")
    assert (out["rise"], out["accessible"]) == (-2.0, False)
    assert nav_links.climb("a", "b", 0.5) == {"rise": 0.5, "accessible": True}
    nav_links.RAMPS.add(frozenset(("a", "b")))
    try:
        assert nav_links.climb("b", "a", -2.0) == {"rise": -2.0, "accessible": True}
    finally:
        nav_links.RAMPS.discard(frozenset(("a", "b")))
    assert frozenset(("MH/F01", "SB/F01")) in nav_links.RAMPS  # data/ramps.json


def test_uneven_connection_links_its_floors_instead_of_same_y(monkeypatch):
    """Routes map 'MFH01 to MT B1': the listed floors link, the same-y pair of those buildings does not."""
    graphs, ways, walks = two_buildings()
    ys = {"A/F01": 0.0, "B/F01": 0.0, "B/F02": 4.0}
    monkeypatch.setattr(nav_links, "UNEVEN", {frozenset(("A/F01", "B/F02"))})
    g, _, _ = bg.campus(graphs, ys, ways, ys, lambda x, z: 0.0, None, walks)
    links = [(e["from"], e["to"]) for e in g["edges"] if e["kind"] == "building_link"]
    assert links == [("A/F01/n1", "B/F02/n0")]
    # a stair in the gap is the uneven connection's climb (AD-PF), but walls off a same-y pair
    stair = bg.Polygon(box(10.5, -1, 12.5, 1))
    walks = {f: (bg.Polygon(box(x0, -1, x1, 1)), bg.Polygon(), stair)
             for f, x0, x1 in (("A/F01", -1, 10.5), ("B/F01", 12.5, 31), ("B/F02", 10.9, 31))}
    g, _, _ = bg.campus(graphs, ys, ways, ys, lambda x, z: 0.0, None, walks)
    assert [(e["from"], e["to"]) for e in g["edges"] if e["kind"] == "building_link"] == [("A/F01/n1", "B/F02/n0")]
    monkeypatch.setattr(nav_links, "UNEVEN", set())
    g, _, _ = bg.campus(graphs, ys, ways, ys, lambda x, z: 0.0, None, walks)
    assert not any(e["kind"] == "building_link" for e in g["edges"])


def test_indoor_ways_stay_off_the_walkways_and_bridges_get_a_deck():
    """A walkway along x 0 crosses a 100 m bridge (z 400-500) over a road cut: deck nodes go linearly from one abutment's
    ground to the other's, abutments and ground ways stay on the ground. A parallel indoor way adds nothing."""
    lat0, lon0, r = bg.build_layout.LAT0, bg.build_layout.LON0, bg.build_layout.EARTH_R
    ll = lambda x, y: [lat0 - math.degrees(y / r), lon0 + math.degrees(x / (r * math.cos(math.radians(lat0))))]
    ways = [{"id": 1, "highway": "footway", "nodes": [1, 2], "ring": [ll(0, 0), ll(0, 400)]},
            {"id": 2, "highway": "footway", "bridge": "yes", "layer": "1", "nodes": [2, 3], "ring": [ll(0, 400), ll(0, 500)]},
            {"id": 3, "highway": "footway", "nodes": [3, 4], "ring": [ll(0, 500), ll(0, 900)]},
            {"id": 4, "highway": "footway", "indoor": "yes", "nodes": [5, 6], "ring": [ll(10, 0), ll(10, 900)]}]
    ground = lambda x, z: 2.0 if z < 400.5 else 6.0 if z > 499.5 else 0.0
    g, _, _ = bg.campus({}, {}, ways, {}, ground)
    assert not any(n["id"] in ("osm/5", "osm/6") or n["id"].startswith("osm/4/") for n in g["nodes"])
    ys = {n["id"]: n.get("y") for n in g["nodes"]}
    assert [ys[f"osm/2/1.{j}"] for j in range(1, 5)] == [2.8, 3.6, 4.4, 5.2]
    assert ys["osm/2"] is ys["osm/3"] is ys["osm/1/1.1"] is None
    assert nav_campus.elevated({"bridge": "yes"}) and nav_campus.elevated({"layer": "2"})
    assert not any(map(nav_campus.elevated, ({"layer": "1", "tunnel": "yes"}, {"bridge": "no"}, {"layer": "-1"}, {"layer": "1;2"})))
    # LiDAR deck over the far half (1110 m a.s.l., datum 1100): those nodes sit on it, the rest lean between it and the
    # near abutment's ground; without a datum the deck is ignored
    ways[1]["deck"] = [None] * 50 + [1110.0] * 51
    assert bg.campus({}, {}, ways, {}, ground)[0] == g
    ys = {n["id"]: n.get("y") for n in bg.campus({}, {}, ways, {}, ground, 1100.0)[0]["nodes"]}
    assert [ys[f"osm/2/1.{j}"] for j in range(1, 5)] + [ys["osm/3"]] == [4.67, 7.33, 10.0, 10.0, 10.0]
    assert ys["osm/2"] is ys["osm/3/1.1"] is None


def test_tunnel_nodes_go_below_the_ground_but_its_portals_and_building_passages_stay():
    lat0, lon0, r = bg.build_layout.LAT0, bg.build_layout.LON0, bg.build_layout.EARTH_R
    ll = lambda x, y: [lat0 - math.degrees(y / r), lon0 + math.degrees(x / (r * math.cos(math.radians(lat0))))]
    ways = [{"id": 1, "highway": "footway", "nodes": [1, 2], "ring": [ll(0, 0), ll(0, 400)]},
            {"id": 2, "highway": "footway", "tunnel": "yes", "layer": "-1", "nodes": [2, 3], "ring": [ll(0, 400), ll(0, 500)]},
            {"id": 3, "highway": "footway", "tunnel": "building_passage", "nodes": [3, 4], "ring": [ll(0, 500), ll(0, 900)]}]
    ys = {n["id"]: n.get("y") for n in bg.campus({}, {}, ways, {}, lambda x, z: 1.0)[0]["nodes"]}
    assert ys["osm/2/1.1"] == 1.0 - nav_campus.DEPTH
    assert ys["osm/2"] is ys["osm/3"] is ys["osm/3/1.1"] is ys["osm/1/1.1"] is None


def test_deck_profile_takes_the_lowest_smooth_reading_and_caps_the_slope():
    """Rough readings (railings, trees) are skipped, a roof over an end is cut to SLOPE from the deck beside it."""
    import osm_decks
    z, ok = [12.9, 7.2, 7.2, 7.2, 7.2, 5.5, 5.5, 5.6, 9.0, 5.6], [True, False, False, False] + [True] * 4 + [False, True]
    assert osm_decks.profile(z, ok) == [7.5, 6.5] + [5.5] * 8
    assert osm_decks.profile([1.0, 2.0], [False, False]) == [None, None]


# terrain.ts y() at these points on the same mesh (viewer/src/map/ground/terrain.test.ts): a 2 m bump in the middle of
# 3 x 3 lattice points at x, z = 5, 15, 25; a vertex, both legs, past the edge (clamped)
GRID = {"x0": 0, "z0": 0, "step": 20, "nx": 2, "nz": 2,
        "tin": {"x0": 5, "z0": 5, "step": 10, "n": 2, "w": 2, "h": 2, "v": [0, 0, 0, 2, 0, 0, 2, 2, 0, 0, 2, 0, 1, 1, 20],
                "t": [1, 0, 4, 2, 1, 4, 3, 2, 4, 0, 3, 4]}}
TS_Y = [((5, 5), 0), ((15, 15), 2), ((10, 10), 1), ((12, 8), 0.6), ((8, 12), 0.6), ((22, 15), 0.6), ((-30, 40), 0),
        ((15, -500), 0)]


def test_ground_matches_the_viewers_terrain():
    y = terrain.ground(GRID)
    for (x, z), want in TS_Y:
        assert abs(y(x, z) - want) < 1e-9, (x, z)
    assert terrain.ground(None)(3, 4) == 0.0


def test_floor_heights_add_the_building_base_or_the_ground_at_its_centre():
    t = {**GRID, "buildings": {"A": 1.5}}
    layout = {"A": {"center": [0, 0], "floors": {"A/F01": {"y": 0.0}, "A/F02": {"y": 4.0}}},
              "B": {"center": [10, 10], "floors": {"B/F01": {"y": 0.0}}}}  # no base: ground 1 m at its centre
    assert terrain.floor_heights(t, layout) == {"A/F01": 1.5, "A/F02": 5.5, "B/F01": 1.0}


def test_a_door_pair_across_a_corridor_gets_two_leaves():
    """Two corridors meeting in a wall (0.1 m) with two 0.9 m doorways split by a centre post the outline steps around:
    a leaf in each. Corridors meeting with no wall between stay open floor."""
    def leaves(wall):
        a = [[0, 0], [10 - wall, 0], [10 - wall, 3], [10, 3], [10, 3.9], [9.95, 3.9], [9.95, 4], [10, 4], [10, 4.9],
             [10 - wall, 4.9], [10 - wall, 8], [0, 8]]
        f = {"id": "B/F01", "order": 1, "spaces": [space("B/F01/a", "corridor", a), space("B/F01/b", "corridor", box(10, 0, 20, 8))]}
        d = {"floors": [f]}
        g, _ = bg.build("B", d, entry(d))
        return sorted((round(n["point"][0], 2), round(n["point"][1], 2)) for n in g["nodes"] if n["kind"] == "door" and "rot" in n)
    assert leaves(0.1) == [(10.0, 3.45), (10.0, 4.45)]
    assert leaves(0.0) == []


def test_doors_drawn_shut_across_a_corridor_get_leaves_and_join_it():
    """ES floor 1 to SB: the door pair is a line 8 cm thick in a 16 cm wall, not a gap in it. A line as thin all the way across is a wall."""
    def built(pier):
        a = [[0, 0], [10 - pier, 0], [10 - pier, 3], [9.92, 3], [9.92, 4.9], [10 - pier, 4.9], [10 - pier, 8], [0, 8]]
        f = {"id": "B/F01", "order": 1, "spaces": [space("B/F01/a", "corridor", a), space("B/F01/b", "corridor", box(10, 0, 20, 8))]}
        d = {"floors": [f]}
        g, _ = bg.build("B", d, entry(d))
        doors = [n for n in g["nodes"] if n["kind"] == "door"]
        return [(round(n["point"][1], 2), n["w"]) for n in doors if "rot" in n], components(g)
    (at, w), = built(0.16)[0]
    assert abs(at - 3.95) < 0.05 and abs(w - 1.9) < 0.1 and len(built(0.16)[1]) == 1
    assert built(0.08)[0] == []


def crossings(g, d, e):
    """Same-floor walk edges that cross a wall (leave the union of the floor's space outlines) or pass through a room
    they don't belong to (both ends in it, not both corridor nodes: its node, doors and bends)."""
    poly = lambda f, s: nav_geometry.polygon(e["floors"][f["id"]], s["polygon"])  # noqa: E731
    area = {f["id"]: shapely.union_all([poly(f, s).buffer(0.03) for s in f["spaces"]]).buffer(0.02) for f in d["floors"]}
    rooms = {f["id"]: [poly(f, s) for s in f["spaces"] if s["kind"] != "corridor"] for f in d["floors"]}
    nodes = {n["id"]: n for n in g["nodes"]}
    out = []
    for x in g["edges"]:
        a, b = nodes[x["from"]], nodes[x["to"]]
        if x["kind"] != "walk" or a["floorId"] != b["floorId"] or "exit" in (a["kind"], b["kind"]):
            continue
        line = LineString([a["point"], b["point"]])
        own = lambda r: all(r.buffer(0.05).contains(shapely.Point(n["point"])) for n in (a, b)) and not a["kind"] == b["kind"] == "corridor"  # noqa: E731
        if line.difference(area[a["floorId"]]).length > 0.05 or \
                any(line.intersection(r.buffer(-0.1)).length > 0.1 and not own(r) for r in rooms[a["floorId"]]):
            out.append((a["id"], b["id"]))
    return out


def test_island_room_in_a_corridor_is_walked_around():
    """A stair and an elevator drawn on top of a wide corridor (the corridor's outline has no hole for them): the
    centreline goes around them, each is entered through its door only."""
    f = {"id": "B/F01", "order": 1, "spaces": [
        space("B/F01/c", "corridor", box(0, 0, 30, 10)),
        space("B/F01/s", "stair", box(12, 3, 16, 7)), space("B/F01/e", "elevator", box(16, 3, 18, 7))]}
    d = {"floors": [f]}
    g, _ = bg.build("B", d, entry(d))
    assert crossings(g, d, entry(d)) == []
    assert len(components(g)) == 1


def test_corridors_back_to_back_stay_apart():
    """Two corridors 0.2 m apart (a wall): each keeps its own centreline, none crosses the wall between them."""
    f = {"id": "B/F01", "order": 1, "spaces": [
        space("B/F01/a", "corridor", box(0, 0, 30, 2)), space("B/F01/b", "corridor", box(0, 2.2, 30, 4.2)),
        space("B/F01/link", "corridor", box(30, 0, 32, 4.2))]}  # joined at the far end only
    d = {"floors": [f]}
    g, _ = bg.build("B", d, entry(d))
    assert crossings(g, d, entry(d)) == []
    ys = {round(n["point"][1]) for n in g["nodes"] if n["kind"] == "corridor" and n["point"][0] < 25}
    assert ys == {1, 3}


def test_u_shaped_room_reaches_its_doors_without_crossing_walls():
    """A U room opening onto two corridors at the ends of its arms: no straight line from its centre reaches both."""
    f = {"id": "B/F01", "order": 1, "spaces": [
        space("B/F01/c", "corridor", box(0, 0, 30, 2)),
        space("B/F01/c2", "corridor", box(12.2, 2, 14.2, 20)),
        space("B/F01/U", "room", [[0, 2], [12, 2], [12, 4], [4, 4], [4, 18], [12.2, 18], [12.2, 20], [0, 20]])]}
    d = {"floors": [f]}
    g, _ = bg.build("B", d, entry(d))
    assert crossings(g, d, entry(d)) == []
    assert len(components(g)) == 1


def test_door_attaches_to_a_corridor_node_it_can_see():
    """A door at the back of a shallow niche (its centreline spur is pruned): its edge into the corridor stays in it."""
    f = {"id": "B/F01", "order": 1, "spaces": [
        space("B/F01/c", "corridor", [[0, 0], [30, 0], [30, 2], [15.8, 2], [15.8, 3.4], [14.2, 3.4], [14.2, 2], [0, 2]]),
        space("B/F01/r", "room", box(13, 3.4, 17, 7))]}
    d = {"floors": [f]}
    g, _ = bg.build("B", d, entry(d))
    assert crossings(g, d, entry(d)) == []


def test_broken_centreline_is_mended_inside_the_corridor():
    """Two centreline pieces of an L corridor: joined around its inner corner, not across it."""
    part = bg.Polygon(box(0, 0, 30, 2)).union(bg.Polygon(box(28, 0, 30, 20)))
    segs = [((1, 1), (20, 1)), ((29, 10), (29, 19))]
    joins = nav_axis.mend(part, segs)
    ends = {c for j in joins for c in j}
    assert ends & {(1, 1), (20, 1)} and ends & {(29, 10), (29, 19)}
    for p, q in joins:
        assert part.buffer(0.05).contains(LineString([p, q]))


def test_room_drawn_inside_a_room_is_walked_around():
    """An office drawn on top of a suite (no hole in the suite's outline) between the suite's centre and its door."""
    f = {"id": "B/F01", "order": 1, "spaces": [
        space("B/F01/c", "corridor", box(0, 0, 30, 2)),
        space("B/F01/suite", "room", box(0, 2, 10, 12)), space("B/F01/office", "room", box(3, 3, 7, 9))]}
    d = {"floors": [f]}
    g, _ = bg.build("B", d, entry(d))
    assert crossings(g, d, entry(d)) == []
    assert len(components(g)) == 1


def test_wide_dead_end_has_no_corner_spurs():
    """A 2.8 m wide corridor: the medial axis forks into both corners at each end (spurs 2 m long); the centreline
    ends on its middle line instead."""
    segs = nav_axis.axis(bg.Polygon(box(0, 0, 20, 2.8)))
    assert {round(c[1], 1) for s in segs for c in s} == {1.4}


def test_building_link_joins_corridors_that_meet():
    """A's corridor (to x 10.5) and B's: linked through a wall or a short vestibule between them, not across a room or
    a wider gap."""
    graphs, ways, walks = two_buildings()
    ys = {"A/F01": 0.0, "B/F01": 0.3, "B/F02": 4.0}
    a, none = (bg.Polygon(box(-1, -1, 10.5, 1)), bg.Polygon())
    for x, rooms, n in ((10.7, none, 1), (12.5, none, 1), (12.5, bg.Polygon(box(10.6, -1, 12.4, 1)), 0), (14.5, none, 0)):
        walks = {"A/F01": (a, none, none), "B/F01": (bg.Polygon(box(x, -1, 31, 1)), rooms, none)}
        g, _, _ = bg.campus(graphs, ys, ways, ys, lambda x, z: 0.0, None, walks)
        links = [(e["from"], e["to"]) for e in g["edges"] if e["kind"] == "building_link"]
        assert links == [("A/F01/n1", "B/F01/n0")] * n, (x, links)


def test_a_floor_with_no_usable_space_is_empty_not_an_error():
    d = {"floors": [floor("B/F01", 1), {"id": "B/F02", "order": 2, "spaces": [space("B/F02/s", "room", [[0, 0], [1, 1]])]}]}
    g, _ = nav_building.build("B", d, entry(d))
    assert {n["floorId"] for n in g["nodes"] if n["floorId"] != "outdoor"} == {"B/F01"}


def plan_of(bid):
    d = nav_building.json.loads((bg.DATA / f"{bid}.json").read_text())
    return d, nav_building.json.loads((bg.DATA / "layout.json").read_text())["buildings"][bid]


def built(bid, *floors):
    """Graph of some floors of a real building, as build_graph.py reads them, and {space label: node id}."""
    d, e = plan_of(bid)
    d["floors"] = [f for f in d["floors"] if f["id"] in floors]
    g, _ = bg.build(bid, nav_building.by_hand(d, e["floors"]), e)
    return g, {s["label"]: s["id"] for f in d["floors"] for s in f["spaces"]}


def reached(g, start):
    adj = defaultdict(set)
    for e in g["edges"]:
        adj[e["from"]].add(e["to"]), adj[e["to"]].add(e["from"])
    seen, todo = {start}, [start]
    while todo:
        for v in adj[todo.pop()] - seen:
            seen.add(v), todo.append(v)
    return seen


def test_printed_crossings_are_building_links():
    """Crossings on the university's Indoor Building Routes map (2025-11-04) whose corridors the plans draw meeting."""
    pairs = [("AD/F01", "SS/FB1"), ("TFDL/F02", "HNSC/F2"), ("HNSC/F1", "MT/F01"), ("END/FB1", "ENG/FB1"), ("SA/FB1", "ST/FB1")]
    ys, graphs, walks = {}, defaultdict(lambda: {"nodes": [], "edges": []}), {}
    for fid in {f for p in pairs for f in p}:
        bid = fid.split("/")[0]
        d, e = plan_of(bid)
        d["floors"] = [f for f in d["floors"] if f["id"] == fid]
        d, ys[fid] = nav_building.by_hand(d, e["floors"]), e["floors"][fid]["y"]
        graphs[bid]["nodes"] += bg.build(bid, d, e)[0]["nodes"]
        walks[fid] = bg.areas(d["floors"][0], e["floors"][fid])
    for g in graphs.values():
        g["nodes"] = [n for n in g["nodes"] if n["kind"] != "exit"]
    g, _, _ = bg.campus(graphs, ys, [], ys, lambda x, z: 0.0, None, walks)
    links = {frozenset(n.rsplit("/", 1)[0] for n in (e["from"], e["to"])) for e in g["edges"] if e["kind"] == "building_link"}
    assert not [p for p in pairs if frozenset(p) not in links]


def test_hand_read_shafts_ride_and_a_room_that_is_no_elevator_does_not():
    """MacKimmie Tower draws its cars without numbers, 15X on B1 is a room; Mathison Hall's cars are on all four floors."""
    g, _ = built("MT", "MT/FB1", "MT/F01", "MT/F02")
    rides = Counter(tuple(n.rsplit("/", 1)[0] for n in (e["from"], e["to"])) for e in g["edges"] if e["kind"] == "elevator")
    assert rides == {("MT/FB1", "MT/F01"): 2, ("MT/F01", "MT/F02"): 5}
    g, _ = built("MTH", "MTH/F1", "MTH/F2", "MTH/F3", "MTH/F4")
    rides = [e for e in g["edges"] if e["kind"] == "elevator"]
    assert len(rides) == 6 and all(len([x for x in g["edges"] if e["from"] in (x["from"], x["to"]) and x["kind"] == "walk"]) for e in rides)


def test_classrooms_behind_seat_rows_or_in_an_undivided_hall_are_reached():
    g, at = built("ENE", "ENE/F2")
    hall = next(n["id"] for n in g["nodes"] if n["kind"] == "corridor" and math.dist(n["point"], (-174, -250)) < 6)
    assert {at["241"], at["243"]} <= reached(g, hall)
    g, at = built("SS", "SS/FB1", "SS/F01")
    assert at["109"] in reached(g, at["18"])


def test_mathison_hall_is_entered_through_its_hall_not_through_rooms():
    d, e = plan_of("MTH")
    d["floors"] = [f for f in d["floors"] if f["id"] == "MTH/F1"]
    door = tuple(bg.build_layout.to_world([[51.0764647, -114.1247145]])[0])  # OSM entrance=yes at 100Z
    g, _ = bg.build("MTH", nav_building.by_hand(d, e["floors"]), e, [door])
    g["edges"] = [x for x in g["edges"] if not x.get("room") and "space" not in {n["kind"] for n in g["nodes"] if n["id"] in (x["from"], x["to"])}]
    lift = [n["id"] for n in g["nodes"] if n["kind"] == "elevator"]
    assert set(lift) <= reached(g, next(n["id"] for n in g["nodes"] if n["kind"] == "exit"))


def test_no_way_leads_through_the_seating_steps_of_the_engineering_hall():
    g, at = built("ENG", "ENG/FB1")
    stair, room = at["35Y"], at["33"]
    doors = {n["id"] for n in g["nodes"] if n["kind"] == "door"}
    beside = lambda n: {x for e in g["edges"] if n in (e["from"], e["to"]) for x in (e["from"], e["to"])} & doors  # noqa: E731
    assert not beside(stair) & beside(room)
    assert stair in reached(g, room)


def test_hand_read_facts_name_spaces_and_floors_that_exist():
    m = nav_building.MANUAL
    ids = {}
    for b in {s.split("/")[0] for r in m["kinds"] + m["doors"] + m["steps"] + m["links"] + m["solid"] + m["locked"] for s in r.get("spaces") or [r["space"]]}:
        d, e = plan_of(b)
        ids |= {s["id"]: s["label"] for f in nav_building.by_hand(d, e["floors"])["floors"] for s in f["spaces"]}  # a door may be of a stair read by hand
    for r in m["kinds"] + m["doors"] + m["steps"] + m["links"] + m["locked"]:
        assert r["label"] == ids[r["space"]], r
    assert {s for r in m["solid"] for s in r["spaces"]} | {r["to"] for r in m["doors"] if "to" in r} <= ids.keys()
    assert all(r["to"] in plan_of(r["to"].split("/")[0])[1]["floors"] for r in m["links"])
    assert all(f in plan_of(f.split("/")[0])[1]["floors"] for f in [f for r in m["shafts"] for f in r["floors"]] + [r["floor"] for r in m["exits"] if r["floor"]])
