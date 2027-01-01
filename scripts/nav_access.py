"""Which doors of the nav graph need a card or a key (see build_graph.py): their edges get locked=True.

No public source lists the campus's card readers, so this joins what public sources do say:
- OSM tags of entrances and of gates on walkways: access=private or no, locked=yes (data/osm_paths.json, data/osm_all.json)
- buildings Campus Security keeps secured all day (data/access.json, from its building hours list)
- staff-only rooms by the room number's last letter: V shafts, mechanical, electrical and comms rooms, U custodial
  (UCalgary Design Standards 9.7 Room Naming Convention; 5.19 puts card readers on critical equipment rooms)
- rooms a source says need a card (data/graph_manual.json "locked"), and outside doors (its "exits" with locked)
An edge without the mark is unknown, not proven open. An exit a source shows the public goes in by is proven: public=True on its node
(welcome() here, nav_entrances.visited()).

And which corridors the public walks: edges along an OSM indoor=yes way (mapped where people walk through) or along a line of
the university's Indoor Building Routes map (data/ref/indoor_routes.json, when fetched) get public=True.
"""

import re
from collections import Counter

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


def welcome(tags):
    """OSM entrance tags -> the public goes in here: they say so, or it is the building's main entrance."""
    return not shut(tags) and (tags.get("access") in ("yes", "permissive", "public", "customers") or tags.get("entrance") == "main")


def lock(graph, plans, secured, shut_at, keyed=frozenset()):
    """Mark, in place, the edges of one building's graph through locked doors. plans: its floor plans (data/<ID>.json);
    secured: every exit is locked; shut_at: {(x, z)} node points of the exits at locked OSM entrances; keyed: ids of rooms known to
    need a card. Returns how many."""
    staff = {s["id"] for f in plans["floors"] for s in f["spaces"] if STAFF.search(s.get("label") or "")}
    doors = staff | keyed | {n["id"] for n in graph["nodes"] if n["kind"] == "exit" and (secured or tuple(n["point"]) in shut_at)}
    n = 0
    for e in graph["edges"]:
        if e["from"] in doors or e["to"] in doors:
            e["locked"] = True
            n += 1
    return n


def gates(edges, shut_at):
    """Mark, in place, the walks through the locked gates `shut_at` (node ids): all at a gate but one, so that going through it is one locked
    door, not two."""
    seen = set()
    for e in edges:
        for v in {e["from"], e["to"]} & shut_at:
            if v in seen:
                e["locked"] = True
            seen.add(v)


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
    """(edge, floor id, its line) of every corridor edge on one floor, the centrelines only: a door across the corridor is on one."""
    at = {n["id"]: n for n in graph["nodes"]}
    plain = [e for e in graph["edges"] if e["kind"] == "walk" and "cut" not in e]
    ways = Counter(v for e in plain for v, o in ((e["from"], e["to"]), (e["to"], e["from"])) if at[o]["kind"] == "corridor")
    hall = {v for v, n in at.items() if n["kind"] in ("corridor", "exit") or n["kind"] == "door" and ways[v] > 1}
    for e in plain:
        a, b = at[e["from"]], at[e["to"]]
        if a["floorId"] == b["floorId"] and {a["id"], b["id"]} <= hall:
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


def open_floor(graph):
    """Mark, in place, the straight walks across a hall (NavEdge.cut) public when both ends lie on public corridor: the same floor,
    in sight, between two places the public walks. A spot in front of a door, which only such walks lead to, lies on the corridor its
    door leads to."""
    on = {n for e in graph["edges"] if e.get("public") for n in (e["from"], e["to"])}
    ways = {}
    for e in graph["edges"]:
        for a, b in ((e["from"], e["to"]), (e["to"], e["from"])):
            ways.setdefault(a, []).append((b, e))
    kind = {n["id"]: n["kind"] for n in graph["nodes"]}
    for v, out in ways.items():
        if kind[v] == "corridor" and all(e.get("cut") for _, e in out):
            doors = {b for b, _ in out if kind[b] in ("door", "exit")}
            if any(b in on for d in doors for b, e in ways[d] if not e.get("cut")):
                on.add(v)
    for e in graph["edges"]:
        if e.get("cut") and e["from"] in on and e["to"] in on:
            e["public"] = True
