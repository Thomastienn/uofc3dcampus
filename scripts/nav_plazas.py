"""Plazas in the walkway graph (see build_graph.py): OSM draws a plaza as an area, so only the paths over it and its rim were ways to
walk. Here people cross it straight, around what stands on it: grass, walls, steps, water, buildings."""

import numpy as np
import shapely
from shapely.geometry import LineString, Point, Polygon

from nav_geometry import cuts
from nav_osm import pick

FLAT = ("pedestrian", "footway", "path")  # highway=* of an area people walk over (a closed way or multipolygon)
GREEN = {"landuse": ("grass", "flowerbed", "construction"), "natural": ("water", "scrub", "wood", "tree_row", "grassland"), "leisure": ("garden", "pitch"), "amenity": ("fountain",)}
WALLS = ("fence", "wall", "retaining_wall", "hedge", "guard_rail", "jersey_barrier")
ON = 0.6  # m, a walkway node this close to a plaza is on it
DOOR = 3.0  # m, the same for a building's door: its vestibule stands between
CORNER = 0.5  # m, corners are walked around at this distance


def rings(e, to_world):
    """An OSM area's (outer rings, inner rings) as polygons, world; ([], []) for no area."""
    if "line" in e:
        p = to_world(e["line"])
        return ([Polygon(p)] if len(p) > 3 and e["line"][0] == e["line"][-1] else []), []
    out = {"outer": [], "inner": []}
    for m in e.get("members", ()):
        if isinstance(m, dict) and len(m.get("line") or ()) > 1:
            out["inner" if m.get("role") == "inner" else "outer"].append(LineString(to_world(m["line"])))
    with np.errstate(invalid="ignore"):  # GEOS raises the flag on Taylor Quad's holes, all of which come out right
        return tuple([q for q in shapely.get_parts(shapely.polygonize(ls))] for ls in out.values())


def area_of(e, to_world):
    out, holes = rings(e, to_world)
    return shapely.union_all([shapely.make_valid(p) for p in out]).difference(shapely.union_all([shapely.make_valid(p) for p in holes])) if out else None


def houses(elements, to_world):
    """The outline of every building OSM maps, world: more than the ones with plans. Not what people walk under or over."""
    at = [area_of(e, to_world) for e in elements if e["osm"][0] != "n" and (e.get("tags") or {}).get("building") not in (None, "no", "roof", "bridge")]
    return [q for a in at if a is not None for q in shapely.get_parts(a) if q.geom_type == "Polygon"]


def plazas(elements, to_world, footprints):
    """(open floor of every plaza, world; [(its area, way id, tags)]). A multipolygon's id is negative: OSM numbers it apart from ways."""
    flat, block = [], [p.buffer(-1) for p in footprints]  # 1 m: a plaza is drawn up to a wall by eye
    for e in elements:
        t = e.get("tags") or {}
        if e["osm"][0] == "n":
            continue
        if t.get("highway") in FLAT and (t["highway"] == "pedestrian" or t.get("area") == "yes") and t.get("indoor") != "yes" and t.get("access") not in ("no", "private"):
            a = area_of(e, to_world)
            if a is not None and not a.is_empty:
                flat.append((a, int(e["osm"][1:]) * (-1 if e["osm"][0] == "r" else 1), t))
        elif "line" in e and (t.get("barrier") in WALLS or t.get("highway") == "steps"):
            block.append(LineString(to_world(e["line"])).buffer(0.1))
        elif any(t.get(k) in v for k, v in GREEN.items()):
            a = area_of(e, to_world)
            if a is not None:
                block.append(a)
    return shapely.union_all([a.buffer(0.05) for a, _, _ in flat]).difference(shapely.union_all(block)), flat


def corners(part):
    """Points CORNER off the corners a walk across part turns at: those that stick into its floor."""
    inset = part.buffer(-CORNER, join_style="mitre").simplify(0.4)
    out = []
    for q in shapely.get_parts(inset):
        if q.geom_type != "Polygon":
            continue
        for ring in shapely.geometry.polygon.orient(q).exterior, *shapely.geometry.polygon.orient(q).interiors:
            c = list(ring.coords)[:-1]
            for a, b, d in zip(c[-1:] + c[:-1], c, c[1:] + c[:1]):
                if (b[0] - a[0]) * (d[1] - b[1]) - (b[1] - a[1]) * (d[0] - b[0]) < -1e-6:  # turns right: the floor is on the left
                    out.append(b)
    return out


def cross(g, floor, areas, doors, skip, edge):
    """Add to Graph g the straight walks over the plazas' open `floor`, between its walkway nodes, `doors` ({node id: point} of
    exits, on other graphs) and corners. skip: node ids that only pass over or under it (bridges, tunnels). edge(a, b, **facts) adds
    one. Returns how many."""
    n = 0
    links = {}
    for e in g.edges:
        links.setdefault(e["from"], []).append(e)
    nodes = [x for x in g.nodes if x["id"] not in skip]
    tree, dtree, ids = shapely.STRtree([Point(x["point"]) for x in nodes]), shapely.STRtree([Point(p) for p in doors.values()]), list(doors)
    for part in shapely.get_parts(floor):
        if part.geom_type != "Polygon" or part.area < 4:
            continue
        on = [nodes[i]["id"] for i in sorted(tree.query(part, predicate="dwithin", distance=ON))]
        at = [tuple(g.nodes[g.ids[i]]["point"]) for i in on]
        near = [ids[i] for i in sorted(dtree.query(part, predicate="dwithin", distance=DOOR))]
        turn = corners(part)
        who, at = on + near + [None] * len(turn), at + [doors[i] for i in near] + turn
        num = {v: i for i, v in enumerate(who) if v}
        known = [(num[e["from"]], num[e["to"]], e["meters"]) for v in on for e in links.get(v, ()) if e["to"] in num]
        known += [(num[e["from"]], num[e["to"]], e["meters"]) for v in near for e in links.get(v, ()) if e["to"] in num]
        reach = shapely.union_all([part.buffer(0.1), *(Point(p).buffer(ON + 0.1) for p in at[:len(on)]), *(shapely.shortest_line(part, Point(doors[v])).buffer(0.5) for v in near)])
        found = cuts(reach, at, known)
        used = {}
        for i, j in found:
            used.setdefault(i, set()).add(j), used.setdefault(j, set()).add(i)
        todo = [i for i in used if who[i] is None and len(used[i]) < 2]
        while todo:  # a corner only one walk goes to leads nowhere
            i = todo.pop()
            for j in used.pop(i, ()):
                used[j].discard(i)
                if who[j] is None and len(used[j]) == 1:
                    todo.append(j)
        for i, j in found:
            if j not in used.get(i, ()):
                continue
            for k in (i, j):
                if who[k] is None:
                    who[k] = g.node("outdoor", at[k], "outdoor", nid=f"osm/plaza/{len(g.nodes)}")
            mid = Point((at[i][0] + at[j][0]) / 2, (at[i][1] + at[j][1]) / 2)
            way = min(areas, key=lambda a: a[0].distance(mid))[1]
            edge(who[i], who[j], way=way, cut=True)
            n += 1
    return n


def fences(elements, to_world):
    """What no one walks through, as thin polygons, world: OSM's fences and walls."""
    return [LineString(to_world(e["line"])).buffer(0.3) for e in elements if e["osm"][0] == "w" and "line" in e and (e.get("tags") or {}).get("barrier") in WALLS]


def tags(areas):
    return {i: pick(t) for _, i, t in areas}
