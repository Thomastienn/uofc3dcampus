"""What bars or lights an outdoor walk, marked on the campus graph's edges: the university's closed construction areas and the
street and path lamps. build_graph.py calls mark(); the viewer prices both (viewer/src/route/nav.ts).

Lamp positions are facts; that a path near one is lit is a guess, as no source measures brightness. A lamp's REACH is half the
median distance from a lamp to its second-nearest neighbour of the same kind (the lamps on either side of it in a row), so the
middle of a gap between two still counts: docs/research/swarm/closed-and-lit.md has the count. OSM's own lit=yes or lit=no wins.
"""

import json

import shapely
from shapely import STRtree

from build_layout import to_world
from fetch_amenities import closed_areas

REACH = {"lamp": 12.0, "road": 22.0}  # m: a path lamp, a taller street light


def sources(data):
    """data/ -> mark()'s zones and lamps: those the map draws, OSM's and data/lamps.json's."""
    areas = closed_areas(json.loads((data / "map_layers.json").read_text())["layers"])
    props = json.loads((data / "osm_ground.json").read_text())["props"] + json.loads((data / "lamps.json").read_text())["lamps"]
    lamps = [p for p in props if "lamp" in p["kind"]]
    return [(a["note"], a["ring"]) for a in areas], \
        [("lamp" if p["kind"] == "lamp" else "road", x, z) for p, (x, z) in zip(lamps, to_world([p["at"] for p in lamps]))]


def mark(edges, at, ways, zones, lamps):
    """Set closed and lit on the outdoor walks of edges. at: node id -> [x, z]; ways: OSM way id -> tags;
    zones: [(note, ring)], lamps: [(kind, x, z)], all world metres."""
    walks = [e for e in edges if e["kind"] == "walk"]
    lines = shapely.linestrings([[at[e["from"]], at[e["to"]]] for e in walks])
    for note, ring in zones:
        for i in (shapely.length(shapely.intersection(lines, shapely.Polygon(ring))) > 0).nonzero()[0]:
            walks[i]["closed"] = note
    middles, near = shapely.line_interpolate_point(lines, 0.5, normalized=True), set()
    for kind, reach in REACH.items():
        spots = STRtree([shapely.Point(x, z) for k, x, z in lamps if k == kind])
        near.update(spots.query(middles, predicate="dwithin", distance=reach)[0].tolist())
    for i, e in enumerate(walks):
        said = ways.get(e.get("way"), {}).get("lit")
        if said != "no" and (said or i in near):
            e["lit"] = True
