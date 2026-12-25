"""The university's closed construction areas, marked on the outdoor walks of the campus graph that cross one. build_graph.py calls
mark(); the viewer prices them (FENCED in viewer/src/route/nav.ts)."""

import shapely


def mark(edges, at, areas):
    """Set closed, the area's note, on the outdoor walks of edges that go into one. at: outdoor node or exit id -> [x, z];
    areas: fetch_amenities.closed_areas(), world metres."""
    walks = [e for e in edges if e["kind"] == "walk" and e["from"] in at and e["to"] in at]
    lines = shapely.linestrings([[at[e["from"]], at[e["to"]]] for e in walks])
    for a in areas:
        for i in (shapely.length(shapely.intersection(lines, shapely.Polygon(a["ring"]))) > 0).nonzero()[0]:
            walks[i]["closed"] = a["note"]
