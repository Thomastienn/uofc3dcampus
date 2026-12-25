"""Campus graph: OSM walkways, exits snapped onto them, the ways between buildings (nav_links.py), and the climb of those edges
(see build_graph.py)."""

import heapq
import itertools
import math
from collections import Counter

import shapely
from scipy.sparse import csr_matrix
from scipy.sparse.csgraph import dijkstra
from shapely.geometry import LineString, Point

import build_layout  # lat/lon -> world metres
import nav_entrances
import nav_links
import nav_plazas
from nav_building import MANUAL, Graph
from nav_osm import ramped

OUT_SEG = 20.0  # m, longest outdoor edge (exits snap to walkway nodes)
OUT_MIN = 30  # walkway pieces with fewer nodes are dropped: stubs that would strand an exit
SNAP = 60.0  # m, farthest an exit may be from a walkway
BESIDE = 15.0  # m, farthest other walkway a door is joined to besides the nearest
AROUND = 1.3  # and only when going by the nearest one makes the walk there this many times as long
DEPTH = 4.0  # m, tunnel walk below the ground. shortcut: one storey, not measured per tunnel
STEP_FREE = ("yes", "designated")  # OSM wheelchair=* of an entrance that make it step-free, however far its floor's height is from the drawn ground
# the doors to outside read by eye (nav_entrances.by_hand), by where they stand. `rise`: metres from the door's floor up to the ground
# outside, where the drawn ground is not the real one: levelled round the building (fetch_terrain.py pads), or with no terrace on it
READ = {nav_entrances.stands(e): e for e in MANUAL["exits"]}


def elevated(w):
    """OSM way on a bridge or raised over the ground (layer > 0), not a tunnel."""
    try:
        layer = float(w.get("layer", 0))
    except ValueError:  # "1;2" and the like
        layer = 0
    return w.get("tunnel", "no") == "no" and (w.get("bridge", "no") != "no" or layer > 0)


def underground(w):
    """OSM tunnel below the ground (tunnel=yes and the like, not a building_passage, which runs at grade under a building)."""
    return w.get("tunnel", "no") not in ("no", "building_passage")


def bury(g, under, ground):
    """Walkway nodes inside a tunnel (under: node ids on underground() ways) go DEPTH below the ground; its portals (nodes
    also on a ground way) stay on the ground."""
    portal = {n for e in g.edges for n, o in ((e["from"], e["to"]), (e["to"], e["from"])) if n in under and o not in under}
    for v in under - portal:
        if v in g.ids:
            n = g.nodes[g.ids[v]]
            n["y"] = round(ground(*n["point"]) - DEPTH, 2)


def decks(g, deck, ground, fixed):
    """Give the walkway nodes on a bridge (deck: node ids on elevated() ways) a world `y`, never below the ground under it:
    their LiDAR deck height where known (fixed {node id: y}), else the height at the bridge's anchors (fixed nodes, and the
    ground at its abutments: deck nodes also on a ground way) inverse-weighted by the walk to each along the bridge (two
    anchors: linear along the span). Abutments themselves and a bridge with no anchor stay on the ground."""
    adj = {}
    for e in g.edges:
        if e["from"] in deck and e["to"] in deck:
            adj.setdefault(e["from"], []).append((e["to"], e["meters"])), adj.setdefault(e["to"], []).append((e["from"], e["meters"]))
    fixed = {n: y for n, y in fixed.items() if n in g.ids}
    abut = {n for e in g.edges for n, o in ((e["from"], e["to"]), (e["to"], e["from"])) if n in deck and o not in deck} | set(fixed)
    num, den = Counter(), Counter()
    for a in abut:
        h, dist, todo = fixed.get(a, ground(*g.nodes[g.ids[a]]["point"])), {a: 0.0}, [(0.0, a)]
        while todo:
            d, u = heapq.heappop(todo)
            if d > dist[u] or (u in abut and u != a):  # another anchor takes over past it
                continue
            for v, m in adj.get(u, ()):
                if d + m < dist.get(v, math.inf):
                    dist[v] = d + m
                    heapq.heappush(todo, (d + m, v))
        for v, d in dist.items():
            if v not in abut:
                num[v] += h / max(d, 0.01)  # 0.01: two OSM nodes on one spot
                den[v] += 1 / max(d, 0.01)
    for v, y in [(v, num[v] / den[v]) for v in den] + list(fixed.items()):
        n = g.nodes[g.ids[v]]
        n["y"] = round(max(y, ground(*n["point"])), 2)


def door_links(p, nodes, pts, tree, solid, walk):
    """Walkway nodes (indices) a door at p is joined to: the nearest one whose straight way there passes through no building or
    fence (solid: STRtree of them), else the nearest, and up to two more beside it that are a long way round from there
    (walk(i, j): metres between walkway nodes)."""
    def clear(i):
        line = LineString([p, pts[i]])
        return all(line.intersection(solid.geometries[k]).length < 0.5 for k in solid.query(line, predicate="intersects"))

    near = sorted(tree.query(p, predicate="dwithin", distance=SNAP), key=lambda i: p.distance(pts[i]))
    if not near:
        return []
    first = next((i for i in near[:40] if clear(i)), near[0])
    out, d = [first], p.distance(pts[first])
    if d < 0.5:  # the walkway leads to the door itself
        return out
    for i in near:
        m = p.distance(pts[i])
        if m > BESIDE or len(out) == 3:
            break
        if i != first and all(p.distance(pts[j]) + walk(j, i) > AROUND * m + 3 for j in out) and clear(i):
            out.append(i)
    return out


def campus(graphs, ys, ways, world, ground, datum=None, walks=None, osm=({}, {}), plazas=None, solid=(), shafts=(), apart=None):
    """Graph joining placed buildings ({id: NavGraph}): outdoor walkways (OSM ways in world metres, but not indoor ones:
    the floor plans route those), exit -> nearest walkway edges, and the ways between two buildings (nav_links.links(): ys, walks,
    shafts, apart). Walkway nodes on a
    bridge get their deck's world y (decks(); a way's LiDAR "deck" in m a.s.l. less datum, if datum is given), those in a
    tunnel go below the ground (bury()). Exit edges
    get their climb(): world {floor id: world y} on the building side, the walkway node's y (else
    ground(x, z)) at the walkway. osm: nav_osm.facts(); each walkway edge names its `way`, whose tags are in the graph's `ways`,
    and walkway nodes with tags keep them. Steps are not step-free unless OSM gives them a wheelchair ramp. plazas: nav_plazas.plazas(), crossed straight. solid: what no
    way from a door goes through, polygons in world metres (buildings, fences). Guessed exits of buildings linked to another are
    taken out of graphs."""
    g = Graph()
    deck, dsm, under = set(), {}, set()
    way_tags, node_tags = osm
    for w in ways:
        if w.get("indoor") == "yes":
            continue
        pts = build_layout.to_world(w["ring"])
        prev = g.node("outdoor", pts[0], "outdoor", nid=f"osm/{w['nodes'][0]}")
        on = [prev]
        for i in range(1, len(pts)):
            k = max(1, math.ceil(math.dist(pts[i - 1], pts[i]) / OUT_SEG - 1e-6))
            for j in range(1, k + 1):
                nid = f"osm/{w['nodes'][i]}" if j == k else f"osm/{w['id']}/{i}.{j}"
                cur = g.node("outdoor", pts[i - 1] + (pts[i] - pts[i - 1]) * j / k, "outdoor", nid=nid)
                if cur != prev:
                    g.edge(prev, cur, accessible=w["highway"] != "steps" or ramped(way_tags.get(w["id"], {})), way=w["id"])
                prev = cur
                on.append(cur)
        if underground(w):
            under.update(on)
        if elevated(w):
            deck.update(on)
            if datum is not None and w.get("deck"):  # LiDAR profile (osm_decks.py): each node reads its share of the way
                run = [0.0] + [math.dist(g.nodes[g.ids[a]]["point"], g.nodes[g.ids[b]]["point"]) for a, b in zip(on, on[1:])]
                run = list(itertools.accumulate(run))
                for nid, r in zip(on, run):
                    h = w["deck"][round(r / max(run[-1], 1e-9) * (len(w["deck"]) - 1))]
                    if h is not None:
                        dsm[nid] = h - datum
    adj = {}
    for e in g.edges:
        adj.setdefault(e["from"], set()).add(e["to"]), adj.setdefault(e["to"], set()).add(e["from"])
    keep, seen = set(), set()
    for n in g.nodes:
        if n["id"] in seen:
            continue
        piece, todo = {n["id"]}, [n["id"]]
        while todo:
            for v in adj.get(todo.pop(), ()):
                if v not in piece:
                    piece.add(v), todo.append(v)
        seen |= piece
        if len(piece) >= OUT_MIN:
            keep |= piece
    g.nodes = [n for n in g.nodes if n["id"] in keep]
    g.edges = [e for e in g.edges if e["from"] in keep]
    g.ids = {n["id"]: i for i, n in enumerate(g.nodes)}
    for n in g.nodes:
        if n["id"] in node_tags:
            n["osm"] = node_tags[n["id"]]
    used = {e["way"] for e in g.edges}
    decks(g, deck, ground, dsm)
    bury(g, under, ground)

    between = nav_links.links(graphs, ys, world, walks, shafts, apart)  # its own Graph: its nodes are indoors, no walkway for a door or a plaza
    # a door no source maps stands in only where a building could not be entered otherwise
    for b in {b for e in between.edges if "toBuildingId" in e for b in (e["from"].split("/")[0], e["toBuildingId"])}:
        made = {n["id"] for n in graphs[b]["nodes"] if n["kind"] == "exit" and n.get("guess")}
        graphs[b]["nodes"] = [n for n in graphs[b]["nodes"] if n["id"] not in made]
        graphs[b]["edges"] = [e for e in graphs[b]["edges"] if e["from"] not in made and e["to"] not in made]
    exits = [n for bg in graphs.values() for n in bg["nodes"] if n["kind"] == "exit"]
    door = {n["id"]: n for n in exits}
    on_foot = [n for n in g.nodes]

    def leave(a, b, meters=None, **more):
        """Edge between an exit and a walkway node, or two walkway nodes."""
        a, b = (b, a) if b in door else (a, b)
        if a in door:
            w = g.nodes[g.ids[b]]
            more |= nav_links.climb(a, b, w.get("y", ground(*w["point"])) - world[door[a]["floorId"]])
            more["accessible"] |= door[a].get("osm", {}).get("wheelchair") in STEP_FREE
        g.edge(a, b, meters=meters, **more)

    if plazas:
        way_tags = way_tags | nav_plazas.tags(plazas[1])
        doors = {n["id"]: tuple(n["point"]) for n in exits}
        low = {n["id"] for n in g.nodes if abs(n.get("y", ground(*n["point"])) - ground(*n["point"])) > 1.5}  # bridges over it, tunnels under it

        def over(a, b, **more):
            at = [doors.get(v) or g.nodes[g.ids[v]]["point"] for v in (a, b)]
            leave(a, b, math.dist(*at), **more)

        nav_plazas.cross(g, *plazas, doors, low, over)
        used |= {e["way"] for e in g.edges if "way" in e}
    out = [Point(n["point"]) for n in on_foot]
    tree, blocks = shapely.STRtree(out), shapely.STRtree(list(solid))
    num = {n["id"]: i for i, n in enumerate(g.nodes)}
    ways_on = [e for e in g.edges if e["from"] in num and e["to"] in num]
    net = csr_matrix(([max(e["meters"], 1e-6) for e in ways_on], ([num[e["from"]] for e in ways_on], [num[e["to"]] for e in ways_on])), shape=(len(num), len(num)))
    reached = {}

    def walk(i, j):
        if i not in reached:
            reached[i] = dijkstra(net, directed=False, indices=i, limit=5 * BESIDE)
        return reached[i][j]

    snapped, joined = 0, set()
    for n in exits:
        read = READ.get(tuple(n["point"]), {})
        p = Point(read.get("at", n["point"]))  # a walkway ends where its map has the door
        reached.clear()
        links = door_links(p, on_foot, out, tree, blocks, walk) if out else []
        for i in links:
            if "rise" in read:
                on_foot[i]["y"] = round(world[n["floorId"]] + read["rise"], 2)
            leave(n["id"], on_foot[i]["id"], out[i].distance(Point(n["point"])))
            joined.add((n["id"], on_foot[i]["id"]))
        snapped += bool(links)
    g.edges = [e for e in g.edges if not (e.get("cut") and (e["from"], e["to"]) in joined)]  # the same walk over a plaza

    return {"nodes": g.nodes + between.nodes, "edges": between.edges + g.edges, "ways": {i: t for i, t in way_tags.items() if i in used}}, snapped, len(exits)
