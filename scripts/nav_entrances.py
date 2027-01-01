"""Where people get in and out of each building, from every source that maps doors (see build_graph.py).

- OpenStreetMap entrance=* nodes (data/osm_paths.json): exact, with tags, but many doors are not mapped
- the university's Indoor Building Routes map (data/ref/indoor_routes.json): its entrances, each with its floor, placed to about 1 m
- the university's automatic doors layer (data/map_layers.json)
One door is often in two or three of them: the first source in that order places it. Other doors within SAME of it are that door.
What the maps have wrong or do not say of a door (its floor, above all) is read by eye: by_hand().
"""

import math

import shapely
from shapely.geometry import Point

import nav_access
import nav_geometry
import nav_osm

DOOR_OSM = 3.0  # m, an OSM entrance this close to a footprint belongs to that building
# m, the same where the footprint is an upper floor's: the doors stand under TI's overhangs, 4.6 and 4.8 m inside it. Per
# building, as others have doors farther inside on upper floors (MSC), which would land on the ground floor
DOOR_UNDER = {"TI": 5.0}
# m, an entrance near no footprint belongs to the building up to DOOR_FAR away whose plan draws a ground-floor corridor up to
# DOOR_HALL from it: vestibules and wings the OSM footprint leaves out
DOOR_FAR, DOOR_HALL = 10.0, 1.5
SAME = 8.0  # m, doors of two sources this close are one door: the university's map draws a marker about 3 m across, beside the door
DOOR_PLAN = 8.0  # m, farthest a door of the university's sources may be from the outline of the plan it opens into
LOW = 5.0  # m, a door to outside opens on a floor this close to the ground floor
WALL = 0.5  # m, gap between neighbouring spaces of a plan still counted as one wall
HERE = 1.0  # m, a door read by eye this close to a map's is that door


def osm_doors(entrances, to_world):
    """OSM's entrances: (ways in [(Point, tags)], ways that only lead out [(Point, tags)])."""
    at = [Point(p) for p in to_world([e["at"] for e in entrances])] if entrances else []
    kind = [e["tags"]["entrance"] for e in entrances]
    return ([(p, e["tags"]) for p, e, k in zip(at, entrances, kind) if k not in nav_access.NO_WAY_IN],
            [(p, e["tags"]) for p, e, k in zip(at, entrances, kind) if k in nav_access.OUT])


def doors_of(b, points, rims, halls):
    """Indices of the entrances (world Points) of building b. rims: {building: footprint outline}; halls: b's ground-floor corridors."""
    if b not in rims:
        return []
    return [i for i, p in enumerate(points) if rims[b].distance(p) < DOOR_UNDER.get(b, DOOR_OSM) or (
        rims[b].distance(p) < DOOR_FAR and halls.distance(p) < DOOR_HALL and all(r.distance(p) >= DOOR_OSM for r in rims.values()))]


def university(routes, layers):
    """The doors of the university's two sources: [(Point, floor name or None)], the routes map's first, as it names the floor."""
    out = [(Point(e["at"]), e["floor"]) for e in routes.get("entrances", ())]
    for f in layers.get("automaticDoors", {}).get("features", ()):
        said = (f["attrs"].get("Description") or f["attrs"].get("Discription") or "").strip()
        if said != "No door":
            out.append((Point(f["x"], f["z"]), None))
    return out


def low_floors(plans, floors):
    """{floor id: (its plan's outline, world, its floor name)} of the floors of a building a door may open on. floors: its layout entry's."""
    out = {}
    for f in plans["floors"]:
        if f["id"] in floors and abs(floors[f["id"]]["y"]) <= LOW:
            ps = [nav_geometry.polygon(floors[f["id"]], s["polygon"]).buffer(WALL) for s in f["spaces"] if len(s["polygon"]) > 2]
            if ps:
                out[f["id"]] = (shapely.union_all(ps).buffer(-WALL), f["level"])
    return out


def assign(doors, known, low):
    """{building: [(x, z, floor id or None)]} of the `doors` (university()) that are none of the `known` Points: each on the
    building whose outline is nearest, at most DOOR_PLAN away. low: low_floors() of every building. A door with a floor name goes to a
    floor of that name only."""
    ids = list(low)
    rims = [low[f][0].boundary for f in ids]
    tree, out, taken = shapely.STRtree(rims), {}, list(known)
    for p, level in doors:
        if any(p.distance(q) < SAME for q in taken):
            continue
        near = [i for i in tree.query(p, predicate="dwithin", distance=DOOR_PLAN) if level is None or low[ids[i]][1].lstrip("0") == level.lstrip("0")]
        if near:
            f = ids[min(near, key=lambda i: rims[i].distance(p))]
            out.setdefault(f.split("/")[0], []).append((round(p.x, 2), round(p.y, 2), f if level else None))
            taken.append(p)
    return out


def stands(fact):
    """Where a door read by eye stands: where the plan draws it, else where the map has it."""
    return tuple(fact.get("door", fact["at"]))


def by_hand(doors, facts):
    """Put what was read by eye of single doors (data/graph_manual.json "exits") into `doors` ({building: [(x, z) or (x, z, floor id)]}):
    the door a map has `at` a spot opens on `floor`, whichever building that is in; no floor: it leads in nowhere."""
    for f in facts:
        for b in doors:
            doors[b] = [d for d in doors[b] if math.dist(d[:2], f["at"]) > HERE]
        if f["floor"]:
            doors.setdefault(f["floor"].split("/")[0], []).append((*stands(f), f["floor"]))


def tagged(doors, facts=()):
    """{(x, z) as the graph rounds it: what OSM says of the door there}, the set of those that are locked, and the set of those the public
    goes in by, as OSM or a fact says. facts: by_hand()'s."""
    at = {(round(p.x, 2), round(p.y, 2)): t for p, t in doors}
    at |= {stands(f): t for f in facts for q, t in list(at.items()) if math.dist(q, f["at"]) <= HERE}
    return ({q: nav_osm.pick(t) for q, t in at.items()}, {q for q, t in at.items() if nav_access.shut(t)} | {stands(f) for f in facts if f.get("locked")},
            {q for q, t in at.items() if nav_access.welcome(t)} | {stands(f) for f in facts if f.get("public")})


def visited(doors, marks, shut_at, osm_at):
    """The (x, z), as the graph rounds it, of the door nearest each of the university's `marks` (university()) that shows the public
    goes in there: an automatic door, or a marker of the routes map on a door OSM has too (osm_at). That map's marker alone is no proof: it also
    marks exit-only and card doors. doors: by_hand()'s; a door in shut_at is not the one a mark is about, and none within SAME: no door."""
    at = [q for q in dict.fromkeys((round(d[0], 2), round(d[1], 2)) for ds in doors.values() for d in ds) if q not in shut_at]
    out = set()
    for p, level in marks:
        q = min(at, key=lambda q: math.dist(q, (p.x, p.y)))
        if math.dist(q, (p.x, p.y)) < SAME and (level is None or q in osm_at):  # only the routes map names a floor
            out.add(q)
    return out
