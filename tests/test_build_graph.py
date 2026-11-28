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
    xf = {"mpp": 1.0, "origin": [0.0, 0.0]}
    d = {"floors": [floor("B/F01", 1), floor("B/F02", 2, [space("B/F02/far", "room", box(50, 50, 60, 60))])]}
    g, lonely = bg.build("B", d, {"floors": {"B/F01": xf, "B/F02": xf}})
    assert lonely == ["B/F02/far"]  # touches nothing: reported, not silently linked
    assert sorted(components(g)) == [1, len(g["nodes"]) - 1]
    stairs = [e for e in g["edges"] if e["kind"] == "stair"]
    assert [(e["from"], e["to"], e["accessible"]) for e in stairs] == [("B/F01/stair", "B/F02/stair", False)]
    # the office gets its door on the wall it shares with the room (y = 8), not on a corridor
    office = next(e["to"] for e in g["edges"] if e["from"] == "B/F01/office")
    door = next(n for n in g["nodes"] if n["id"] == office)
    assert door["kind"] == "door" and abs(door["point"][1] - 8) < 0.01


def test_corridor_centreline_stays_inside():
    part = bg.Polygon(box(0, 0, 30, 2)).union(bg.Polygon(box(28, 0, 30, 20)))
    segs = bg.skeleton(part)
    assert segs
    for p, q in segs:
        assert part.contains(bg.LineString([p, q]))
    ys = [p[1] for p, q in segs if p[0] < 20]
    assert all(abs(y - 1) < 0.3 for y in ys)  # middle of the 2 m corridor, within the simplify tolerance
