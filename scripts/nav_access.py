"""Which doors of the nav graph need a card or a key (see build_graph.py): their edges get locked=True.

No public source lists the campus's card readers, so this joins what public sources do say:
- OSM entrance tags: access=private or no, locked=yes (data/osm_paths.json)
- buildings Campus Security keeps secured all day (data/access.json, from its building hours list)
- staff-only rooms by the room number's last letter: V shafts, mechanical, electrical and comms rooms, U custodial
  (UCalgary Design Standards 9.7 Room Naming Convention; 5.19 puts card readers on critical equipment rooms)
An edge without the mark is unknown, not proven open.

And which corridors the public walks: edges along an OSM indoor=yes way (mapped where people walk through) or along a line of
the university's Indoor Building Routes map (data/ref/indoor_routes.json, when fetched) get public=True.

Usage: python3 scripts/nav_access.py   (self-check)
"""

import re

import shapely
from shapely.geometry import LineString

NO_WAY_IN = ("emergency", "exit", "service")  # entrance=* that is no way in for visitors
OUT = ("emergency", "exit")  # of those, the ones people walk out by: exits of the graph with NavNode.out
STAFF = re.compile(r"\d[UV]$")
NEAR = 3.0  # m, a corridor edge with both ends this close to an OSM indoor way runs along it (the ways are drawn by eye)
MAPPED = 20  # m of corridor along the ways for a floor to count as mapped: less is a stair landing or a way of the floor above
ROUTED = 6.0  # m, the same for a line of the Indoor Routes map: floors sharing a corridor are drawn side by side, about 2 m apart
HOME = 1.1  # another floor must fit this many times more metres than the exit floor to be OSM level 0 instead


def shut(tags):
    """OSM entrance tags -> the door is locked to the public."""
    return tags.get("access") in ("private", "no") or tags.get("locked") == "yes"


def lock(graph, plans, secured, shut_at):
    """Mark, in place, the edges of one building's graph through locked doors. plans: its floor plans (data/<ID>.json);
    secured: every exit is locked; shut_at: {(x, z)} node points of the exits at locked OSM entrances. Returns how many."""
    staff = {s["id"] for f in plans["floors"] for s in f["spaces"] if STAFF.search(s.get("label") or "")}
    doors = staff | {n["id"] for n in graph["nodes"] if n["kind"] == "exit" and (secured or tuple(n["point"]) in shut_at)}
    n = 0
    for e in graph["edges"]:
        if e["from"] in doors or e["to"] in doors:
            e["locked"] = True
            n += 1
    return n


def levels(tags):
    """Whole OSM levels of an indoor way; untagged is 0. Half levels are stair flights, no corridor."""
    out = set()
    for v in (tags.get("level") or "0").split(";"):
        try:
            if float(v) == int(float(v)):
                out.add(int(float(v)))
        except ValueError:
            pass
    return out


def halls(graph):
    """(edge, floor id, its line) of every corridor edge on one floor."""
    at = {n["id"]: n for n in graph["nodes"]}
    for e in graph["edges"]:
        a, b = at[e["from"]], at[e["to"]]
        if e["kind"] == "walk" and a["floorId"] == b["floorId"] and not {a["kind"], b["kind"]} - {"corridor", "exit"}:
            yield e, a["floorId"], LineString([a["point"], b["point"]])


def routed(graph, floors, lines):
    """Mark, in place, the corridor edges along a line of the Indoor Routes map on their own floor public. floors: {floor id: the
    plan's level name}; lines: {the map's floor name: world geometry}. The map names the floor, so nothing is guessed. Returns metres newly marked."""
    area = {k.lstrip("0"): shapely.prepare(a) or a for k, a in ((k, g.buffer(ROUTED)) for k, g in lines.items())}
    per = {}  # floor -> [edges along its line], those OSM marked too
    for e, f, line in halls(graph):
        if e.get("public") or ((ar := area.get(floors.get(f, "").lstrip("0"))) and ar.contains(line)):
            per.setdefault(f, []).append(e)
    # under MAPPED metres on a floor is the fit's slack at a stair, not a corridor
    done = [e for es in per.values() if sum(e["meters"] for e in es) >= MAPPED for e in es if not e.get("public")]
    for e in done:
        e["public"] = True
    return round(sum(e["meters"] for e in done))


def public(graph, order, home, ways):
    """Mark, in place, the corridor edges of one building's graph along an OSM indoor way public. order: its floor ids bottom up;
    home: index of the exit floor; ways: {OSM level: world geometry of the indoor ways}. OSM level 0 is not always the exit
    floor (ST, DC: the basement), so the level -> floor shift is the one, at most a floor off, that fits the most metres. Returns metres marked."""
    area = {lv: shapely.prepare(a) or a for lv, a in ((lv, g.buffer(NEAR)) for lv, g in ways.items())}
    hits = {}  # (floor index, level) -> edges along that level's ways
    for e, f, line in halls(graph):
        if f not in order:
            continue
        for lv, ar in area.items():
            if ar.contains(line):
                hits.setdefault((order.index(f), lv), []).append(e)
    fit = {k: sum(e["meters"] for (i, lv), es in hits.items() if i - lv == k for e in es) for k in (home - 1, home, home + 1)}
    k = max(fit, key=lambda k: fit[k] * (HOME if k == home else 1))
    per = {}  # floor index -> its edges along the ways
    for (i, lv), es in hits.items():
        if i - lv == k:
            per.setdefault(i, []).extend(es)
    done = [e for es in per.values() if sum(e["meters"] for e in es) >= MAPPED for e in es]
    for e in done:
        e["public"] = True
    return round(sum(e["meters"] for e in done))


if __name__ == "__main__":
    assert shut({"access": "private"}) and shut({"locked": "yes"}) and not shut({"access": "permissive"}) and not shut({})
    g = {"nodes": [{"id": "c", "kind": "corridor", "point": [0, 0]}, {"id": "x1", "kind": "exit", "point": [1.5, 2]},
                   {"id": "x2", "kind": "exit", "point": [9, 9]}, {"id": "s0", "kind": "space", "point": [3, 3]}, {"id": "s1", "kind": "space", "point": [4, 4]}],
         "edges": [{"from": "c", "to": "x1"}, {"from": "c", "to": "x2"}, {"from": "c", "to": "s0"}, {"from": "s1", "to": "c"}]}
    plans = {"floors": [{"spaces": [{"id": "s0", "label": "117"}, {"id": "s1", "label": "12V"}]}]}
    assert lock(g, plans, False, {(1.5, 2)}) == 2 and [e.get("locked") for e in g["edges"]] == [True, None, None, True]
    assert lock(g, plans, True, set()) == 3 and g["edges"][1]["locked"]
    assert levels({"level": "0;0.5"}) == {0} and levels({}) == {0} and levels({"level": "-1;1"}) == {-1, 1} and levels({"level": "0.5"}) == set()
    c = lambda i, f, x: {"id": i, "floorId": f, "kind": "corridor", "point": [x, 0]}  # noqa: E731
    w = lambda a, b: {"from": a, "to": b, "kind": "walk", "meters": 30}  # noqa: E731
    g = {"nodes": [c("a", "B1", 0), c("b", "B1", 10), c("c", "B1", 40), c("d", "F1", 0), c("e", "F1", 10)],
         "edges": [w("a", "b"), w("b", "c"), w("d", "e")]}
    way = {0: LineString([(0, 1), (10, 1)])}
    assert public(g, ["B1", "F1"], 1, way) == 30 and [e.get("public") for e in g["edges"]] == [None, None, True]  # stacked: exit floor wins
    for e in g["edges"]:
        e.pop("public", None)
    assert public(g, ["B1", "F1"], 1, {0: LineString([(0, 1), (40, 1)])}) == 60 and [e.get("public") for e in g["edges"]] == [True, True, None]
    assert public(g, ["B1", "F1"], 1, {0: LineString([(90, 90), (99, 99)])}) == 0
    assert routed(g, {"B1": "B1", "F1": "01"}, {"01": LineString([(0, 4), (40, 4)])}) == 30 and [e.get("public") for e in g["edges"]] == [True, True, True]
    assert routed(g, {"B1": "B1", "F1": "01"}, {"B1": LineString([(0, 4), (40, 4)])}) == 0  # already marked: not counted twice
    g["edges"] = [{"from": "a", "to": "b", "kind": "walk", "meters": 10}]
    assert routed(g, {"B1": "B1"}, {"B1": LineString([(0, 4), (40, 4)])}) == 0 and "public" not in g["edges"][0]  # too little to call the floor mapped
    print("ok")
