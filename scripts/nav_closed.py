"""The university's closed construction areas, marked on the outdoor walks of the campus graph that cross one, and the lanes made for
walkers round one. build_graph.py calls both; the viewer prices the marks (FENCED in viewer/src/route/nav.ts)."""

import shapely


def mark(edges, at, areas):
    """Set closed, the area's note, on the outdoor walks of edges that go into one. at: outdoor node or exit id -> [x, z];
    areas: fetch_amenities.closed_areas(), world metres."""
    walks = [e for e in edges if e["kind"] == "walk" and e["from"] in at and e["to"] in at]
    lines = shapely.linestrings([[at[e["from"]], at[e["to"]]] for e in walks])
    for a in areas:
        for i in (shapely.length(shapely.intersection(lines, shapely.Polygon(a["ring"]))) > 0).nonzero()[0]:
            walks[i]["closed"] = a["note"]


def lanes(sites, ways):
    """(ways as data/osm_paths.json has them, {walkway node id of the graph: tags}): the lanes of sites (data/worksites_manual.json),
    each between two nodes of ways; one that lost an end to an edit of OpenStreetMap is left out. Their ids are -1, -2 and on."""
    at = {n: p for w in ways for n, p in zip(w["nodes"], w["ring"])}
    out, tags = [], {}
    for lane in (lane for s in sites for lane in s.get("lanes", ())):
        if not {lane["from"], lane["to"]} <= at.keys():
            print(f"closed areas: no lane from {lane['from']} to {lane['to']}, OpenStreetMap has not both any more: redraw it in worksites_manual.json")
            continue
        i = -len(out) - 1
        mid = [f"lane{i}.{k}" for k in range(len(lane["line"]))]
        out.append({"id": i, "highway": "footway", "nodes": [lane["from"], *mid, lane["to"]], "ring": [at[lane["from"]], *lane["line"], at[lane["to"]]]})
        if "kerb" in lane:
            tags[f"osm/{mid[lane['kerb']]}"] = {"barrier": "kerb", "kerb": "raised"}
    return out, tags
