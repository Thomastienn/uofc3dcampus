import math
import sys
from collections import defaultdict
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "scripts"))
import build_graph as bg  # noqa: E402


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
    assert door["kind"] == "door" and abs(door["point"][1] - 8) < 0.01 and "rot" in door  # drawn: no wall gap
    # the room's corridor door faces the corridor (-z, north of it): local +z = (sin rot, cos rot)
    door = next(n for n in g["nodes"] if n["kind"] == "door" and n["floorId"] == "B/F01" and n.get("rot") is not None
                and abs(n["point"][1] - 2) < 0.01 and n["point"][0] < 10)
    assert abs(math.sin(door["rot"])) < 0.01 and math.cos(door["rot"]) < 0


def test_corridor_centreline_stays_inside():
    part = bg.Polygon(box(0, 0, 30, 2)).union(bg.Polygon(box(28, 0, 30, 20)))
    segs = bg.skeleton(part)
    assert segs
    for p, q in segs:
        assert part.contains(bg.LineString([p, q]))
    ys = [p[1] for p, q in segs if p[0] < 20]
    assert all(abs(y - 1) < 0.3 for y in ys)  # middle of the 2 m corridor, within the simplify tolerance


def test_campus_joins_buildings_on_one_storey_and_exits_to_walkways():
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
    ys = {"A/F01": 0.0, "B/F01": 0.3, "B/F02": 4.0}  # B/F02 n0 is closest to A's dead end, but a storey up
    lat0, lon0, r = bg.build_layout.LAT0, bg.build_layout.LON0, bg.build_layout.EARTH_R
    ll = lambda x, y: [lat0 - math.degrees(y / r), lon0 + math.degrees(x / (r * math.cos(math.radians(lat0))))]
    ways = [{"id": 1, "highway": "footway", "nodes": [10, 11], "ring": [ll(-5, 0), ll(-5, 2 * bg.OUT_MIN * bg.OUT_SEG)]},
            {"id": 2, "highway": "footway", "nodes": [20, 21], "ring": [ll(-2, 0), ll(-2, 5)]}]  # stub: dropped
    g, snapped, exits = bg.campus(graphs, ys, ways)
    links = [(e["from"], e["to"], e["toBuildingId"]) for e in g["edges"] if e["kind"] == "building_link"]
    assert links == [("A/F01/n1", "B/F01/n0", "B")]
    assert (snapped, exits) == (1, 1)
    out = [e for e in g["edges"] if e["from"] == "A/F01/x"]
    assert len(out) == 1 and abs(out[0]["meters"] - 4) < 0.05  # past the nearer stub, to the walkway's first node
    assert sum(e["kind"] == "walk" for e in g["edges"]) == 2 * bg.OUT_MIN + 1  # the walkway in OUT_SEG edges, plus the exit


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
    assert "rot" not in guess  # routable, but no door leaf where the plan draws a wall


def test_treads_in_a_corridor_are_steps():
    f = floor("B/F01", 1)
    f["features"] = [{"kind": "stair_lines", "shapeIds": ["t"]}]
    f["primitives"] = [{"id": "t", "commands": [["M", 15, 0.2], ["L", 15, 1.8]]}]
    d = {"floors": [f]}
    g, _ = bg.build("B", d, entry(d))
    pt = {n["id"]: n["point"] for n in g["nodes"]}
    walk = [e for e in g["edges"] if e["kind"] == "walk" and pt[e["from"]][1] < 2 and pt[e["to"]][1] < 2]
    steps = [e for e in walk if not e["accessible"]]
    assert len(steps) == 1 and min(pt[steps[0]["from"]][0], pt[steps[0]["to"]][0]) <= 15 <= max(pt[steps[0]["from"]][0], pt[steps[0]["to"]][0])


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
