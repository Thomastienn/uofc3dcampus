"""Which doors of the nav graph need a card or a key (see build_graph.py): their edges get locked=True.

No public source lists the campus's card readers, so this joins what public sources do say:
- OSM entrance tags: access=private or no, locked=yes (data/osm_paths.json)
- buildings Campus Security keeps secured all day (data/access.json, from its building hours list)
- staff-only rooms by the room number's last letter: V shafts, mechanical, electrical and comms rooms, U custodial
  (UCalgary Design Standards 9.7 Room Naming Convention; 5.19 puts card readers on critical equipment rooms)
An edge without the mark is unknown, not proven open.

Usage: python3 scripts/nav_access.py   (self-check)
"""

import re

NO_WAY_IN = ("emergency", "exit", "service")  # entrance=* that is no way in for visitors: not an exit of the graph
STAFF = re.compile(r"\d[UV]$")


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


if __name__ == "__main__":
    assert shut({"access": "private"}) and shut({"locked": "yes"}) and not shut({"access": "permissive"}) and not shut({})
    g = {"nodes": [{"id": "c", "kind": "corridor", "point": [0, 0]}, {"id": "x1", "kind": "exit", "point": [1.5, 2]},
                   {"id": "x2", "kind": "exit", "point": [9, 9]}, {"id": "s0", "kind": "space", "point": [3, 3]}, {"id": "s1", "kind": "space", "point": [4, 4]}],
         "edges": [{"from": "c", "to": "x1"}, {"from": "c", "to": "x2"}, {"from": "c", "to": "s0"}, {"from": "s1", "to": "c"}]}
    plans = {"floors": [{"spaces": [{"id": "s0", "label": "117"}, {"id": "s1", "label": "12V"}]}]}
    assert lock(g, plans, False, {(1.5, 2)}) == 2 and [e.get("locked") for e in g["edges"]] == [True, None, None, True]
    assert lock(g, plans, True, set()) == 3 and g["edges"][1]["locked"]
    print("ok")
