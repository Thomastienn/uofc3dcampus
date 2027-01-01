"""The walking graph (data/graph) priced as viewer/src/route/nav.ts prices it, on Best and on step-free, for build_analysis.py:
one search gives the walk from a room to every other, so all the classrooms take seconds. compare() costs routes with nav.ts itself.
"""
import json
import subprocess
from collections import defaultdict
from pathlib import Path

import numpy as np
from scipy.sparse import csr_matrix
from scipy.sparse.csgraph import dijkstra

ROOT = Path(__file__).resolve().parent.parent
# the same numbers as in nav.ts and ground.ts, where each is explained
UP, DOWN, WAIT, RIDE, STOP, STOP_ODDS, STOREY = 4.5, 3.5, 35, 1, 10, .25, 4
PACE = 80  # metres a minute
LOCKED, FENCED, EMERGENCY, UNSURE, NEVER_ROOMS, UNPROVEN, ROAD = 1_000_000, 1_000_000, 80, 1000, 100, 2, 1.5
BARRIER, LIMITED, ROUGH = 2000, 80, 2
LOOSE = {"dirt", "earth", "grass", "gravel", "ground", "mud", "pebblestone", "sand", "unpaved", "woodchips"}
BUMPY = {"bad", "very_bad", "horrible", "very_horrible", "impassable"}
WALKWAY = {"footway", "path", "cycleway", "pedestrian", "steps"}
CARS = {"primary", "primary_link", "secondary", "secondary_link", "tertiary", "tertiary_link", "unclassified", "residential", "service"}
# a way that costs this much more goes through a card door, or for a wheelchair past something it cannot pass
BEHIND_A_CARD, BLOCKED = LOCKED * .9, BARRIER * .75


def barrier(tags):
    if not tags:
        return 0
    if tags.get("wheelchair") == "limited":
        return LIMITED
    if tags.get("wheelchair") in ("yes", "designated"):
        return 0
    if tags.get("kerb") == "raised" and tags.get("highway") != "bus_stop":
        return BARRIER
    return BARRIER if tags.get("wheelchair") == "no" else 0


class Graph:
    """Edges as arrays: a -> b, and every price as [walked from a to b, walked from b to a]."""

    def __init__(self, parts):
        self.nodes = nodes = [n for p in parts for n in p["nodes"]]
        self.index = index = {n["id"]: i for i, n in enumerate(nodes)}
        edges = [e for p in parts for e in p["edges"] if e["from"] in index and e["to"] in index]
        ways = {k: w for p in parts for k, w in (p.get("ways") or {}).items()}
        self.n = len(nodes)
        self.a = a = np.array([index[e["from"]] for e in edges])
        self.b = b = np.array([index[e["to"]] for e in edges])
        self.meters = np.array([e["meters"] for e in edges], float)
        self.kind = kind = np.array([e["kind"] for e in edges])
        self.accessible = np.array([e["accessible"] for e in edges])
        self.node_kind = nk = np.array([n["kind"] for n in nodes])
        self.floor = floor = np.array([n["floorId"] for n in nodes])
        self.building = np.array([n["id"].split("/")[0] for n in nodes])
        self.point = np.array([n["point"] for n in nodes], float)
        self.space = nk == "space"
        self.outdoor = (floor[a] == "outdoor") | (floor[b] == "outdoor")
        self.room = np.array([bool(e.get("room")) for e in edges]) | self.space[a] | self.space[b]
        public = np.array([bool(e.get("public")) for e in edges])
        hall = (nk == "corridor") | (nk == "exit")
        self.unproven = ~public & (kind == "walk") & np.isin(floor[a], floor[a][public]) & hall[a] & hall[b]
        self.seconds = self._climb(edges)
        level = (kind != "stair") & (kind != "elevator")
        self.base = [np.where(level, self.meters, 0) + PACE / 60 * s for s in self.seconds]
        self._doors(edges)
        tags = [ways.get(str(e["way"])) if "way" in e else None for e in edges]
        self.road = np.array([(t or {}).get("highway") in CARS for t in tags])
        self.wheel = self._wheel(edges, tags)
        self.at = defaultdict(list)  # node -> (edge, 0 when walked away from a, far node)
        for i, (u, v) in enumerate(zip(a.tolist(), b.tolist())):
            self.at[u].append((i, 0, v))
            self.at[v].append((i, 1, u))

    def _climb(self, edges):
        car = self.node_kind == "elevator"
        into_car = (self.kind != "elevator") & (car[self.a] | car[self.b])
        rise = np.array([e.get("rise", STOREY if e["kind"] in ("stair", "elevator") else 0) for e in edges], float)
        rises = np.array([e.get("rise", 1) >= 0 for e in edges])
        ride = abs(rise) * (RIDE + STOP_ODDS * STOP / STOREY)
        wait = np.where(into_car, (WAIT - STOP_ODDS * STOP) / 2, 0)
        return [np.where(self.kind == "elevator", ride, abs(rise) * np.where(rises == forward, UP, DOWN) + wait) for forward in (True, False)]

    def _doors(self, edges):
        """toll: metres more for a door that needs a card or may need one, one that only lets people out, an alarmed exit, or a walk closed for construction."""
        a, b, bld = self.a, self.b, self.building
        exits, link = self.node_kind == "exit", np.array(["toBuildingId" in e for e in edges])
        is_exit = (exits[a] != exits[b]) & (bld[a] == bld[b]) & ~self.outdoor
        into = [np.where(link, bld[b], np.where(is_exit & exits[a], bld[a], "")), np.where(link, bld[a], np.where(is_exit & exits[b], bld[b], ""))]
        locked, closed = (np.array([bool(e.get(k)) for e in edges]) for k in ("locked", "closed"))
        public = np.array([bool(n.get("public")) for n in self.nodes])
        way_out = {i: self.nodes[a[i] if exits[a[i]] else b[i]].get("out") for i in np.nonzero(is_exit)[0]}
        shut = {}
        for i, out in way_out.items():
            if not out:
                shut[bld[a[i]]] = shut.get(bld[a[i]], True) and bool(locked[i])
        sealed = [k for k, v in shut.items() if v]
        between_open = ~np.isin(bld[a], sealed) & ~np.isin(bld[b], sealed)
        self.own_door = locked & ~is_exit & ~link
        self.toll = []
        for d in (0, 1):
            card = locked & np.where(is_exit, into[d] != "", np.where(link, np.isin(into[d], sealed) | between_open, True))
            unsure = is_exit & (into[d] != "") & ~public[(a, b)[d]]
            toll = np.where(card, float(LOCKED), np.where(closed, FENCED, np.where(unsure, UNSURE, 0)))
            for i, out in way_out.items():
                if out:
                    toll[i] = np.inf if into[d][i] else EMERGENCY if out == "emergency" else 0
            self.toll.append(toll)

    def _wheel(self, edges, tags):
        length = defaultdict(float)
        for e in edges:
            if "way" in e:
                length[e["way"]] += e["meters"]
        out = np.zeros(len(edges))
        for i, (e, t) in enumerate(zip(edges, tags)):
            for v in (self.a[i], self.b[i]):
                if self.node_kind[v] == "exit" or (t or {}).get("highway") in WALKWAY:
                    out[i] += barrier(self.nodes[v].get("osm")) / 2
            if t:
                out[i] += barrier(t) * e["meters"] / (length[e["way"]] or 1)
                if t.get("wheelchair") != "yes" and (t.get("surface") in LOOSE or t.get("smoothness") in BUMPY):
                    out[i] += e["meters"] * (ROUGH - 1)
        return out

    def prices(self, step_free=False, indoors=False):
        """(through, own): what each edge costs, and what it costs where the room it touches is the walk's first or last."""
        off = (step_free & ~self.accessible) | (indoors & self.outdoor)
        times = np.where(self.unproven, UNPROVEN, np.where(self.road, ROAD, 1))
        out = []
        for rooms in (np.where(self.room, 1 + NEVER_ROOMS, 1), 1):
            # scipy reads a cost of 0 as no edge
            out.append([np.where(off, np.inf, np.maximum(self.base[d] * times * rooms + self.toll[d] + step_free * self.wheel, 1e-6)) for d in (0, 1)])
        return out

    def search(self, starts, prices, trace=False):
        """Cost from each start to every node, a row each; trace: also the node before each. A walk
        traced back ends past the last node, one short of its start."""
        through, own = prices
        n, k = self.n, len(starts)
        frm, to, cost = [self.a, self.b], [self.b, self.a], list(through)
        for j, s in enumerate(starts):
            for i, d, v in self.at[s]:
                card = self.toll[d][i] if self.space[s] and self.own_door[i] else 0  # it opens from inside
                frm.append([n + j]), to.append([v]), cost.append([own[d][i] - card])
        frm, to, cost = map(np.concatenate, (frm, to, cost))
        order = np.lexsort((cost, to, frm))
        order = order[np.isfinite(cost[order])]
        frm, to, cost = frm[order], to[order], cost[order]
        first = np.ones(len(frm), bool)  # of parallel edges the cheapest: csr_matrix would add them up
        first[1:] = (frm[1:] != frm[:-1]) | (to[1:] != to[:-1])
        matrix = csr_matrix((cost[first], (frm[first], to[first])), shape=(n + k, n + k))
        found = dijkstra(matrix, indices=range(n, n + k), return_predecessors=trace)
        dist, before = found if trace else (found, None)
        dist[range(k), starts] = 0  # so a room off this one is reached by the door between them
        if trace:
            before[range(k), starts] = range(n, n + k)
            return dist, before
        return dist

    def arrive(self, dist, room, prices):
        """(cost, node before) of getting into a room by its cheapest door, for each start of a search."""
        doors = self.at[room]
        if not doors:
            return np.full(len(dist), np.inf), np.full(len(dist), -1)
        costs = np.stack([dist[:, v] + prices[1][1 - d][i] for i, d, v in doors])
        best = costs.argmin(0)
        return costs.min(0), np.array([v for _, _, v in doors])[best]

    def matrix(self, starts, ends, prices):
        """Cost from every start to every end."""
        dist = self.search(starts, prices)
        return np.stack([self.arrive(dist, e, prices)[0] for e in ends], 1)

    def steps(self, prices):
        """(keys, edge, direction) of the cheapest edge between each two neighbour nodes; its key is from * n + to, in order."""
        cost, edge = np.r_[prices[0], prices[1]], np.tile(np.arange(len(self.a)), 2)
        key = np.r_[self.a, self.b] * self.n + np.r_[self.b, self.a]
        order = np.lexsort((cost, key))
        keys, first = np.unique(key[order], return_index=True)
        return keys, edge[order][first], (order[first] >= len(self.a)).astype(int)


class Trips:
    """The walk from every start to every end: `cost` as the router prices it, and on asking its nodes and minutes."""

    def __init__(self, graph, starts, ends, prices):
        self.graph, self.starts, self.ends = graph, starts, ends
        dist, self.before = graph.search(starts, prices, trace=True)
        cost, self.last = zip(*(graph.arrive(dist, e, prices) for e in ends))
        self.cost = np.stack(cost, 1)
        self.through, self.own = (graph.steps(p) for p in prices)

    def path(self, s, t):
        """Nodes from start s to end t (their places in the lists), both included."""
        out = [self.ends[t], self.last[t][s]]
        while out[-1] < self.graph.n:
            out.append(self.before[s, out[-1]])
        out.pop()
        if out[-1] != self.starts[s]:
            out.append(self.starts[s])
        return np.array(out[::-1])

    def minutes(self, path):
        g, keys, total = self.graph, path[:-1] * self.graph.n + path[1:], 0
        # the first and the last edge touch the walk's own rooms, the rest do not
        for (known, edge, way), part in ((self.own, keys[[0, -1]] if len(keys) > 1 else keys), (self.through, keys[1:-1])):
            k = np.searchsorted(known, part)
            total += g.meters[edge[k]].sum() / PACE + np.choose(way[k], [g.seconds[0][edge[k]], g.seconds[1][edge[k]]]).sum() / 60
        return total


def load():
    files = sorted(p for p in (ROOT / "data" / "graph").glob("*.json") if p.name != "inputs.json")
    if not files:
        raise SystemExit("no data/graph: run python3 scripts/build_graph.py")
    return Graph([json.loads(p.read_text()) for p in files])


COMPARE = """
import fs from "node:fs";
import {navigator, merge} from %s;
const {files, pairs} = JSON.parse(fs.readFileSync(0, "utf8"));
const nav = navigator(merge(files.map((f) => JSON.parse(fs.readFileSync(f, "utf8"))))), at = (id) => ({id, floorId: "", x: 0, z: 0});
console.log(JSON.stringify(pairs.map(([a, b, stepFree]) => nav(at(a), at(b), {outdoor: 0, stairs: stepFree ? Infinity : 0, rooms: Infinity})?.cost ?? null)));
"""


def compare(graph, pairs, files):
    """How many of the routes (from, to, step-free?) nav.ts costs otherwise; it reads the same files."""
    script = COMPARE % json.dumps((ROOT / "viewer/src/route/nav.ts").as_uri())
    ran = subprocess.run(["node", "--input-type=module-typescript", "-e", script], input=json.dumps({"files": list(map(str, files)), "pairs": pairs}),
                         capture_output=True, text=True, check=True)
    theirs, wrong = json.loads(ran.stdout), 0
    for step_free in (False, True):
        mine = [(k, graph.index[a], graph.index[b]) for k, (a, b, s) in enumerate(pairs) if s == step_free]
        prices = graph.prices(step_free)
        dist = graph.search([a for _, a, _ in mine], prices)
        for row, (k, _, b) in enumerate(mine):
            x, y = graph.arrive(dist[row:row + 1], b, prices)[0][0], np.inf if theirs[k] is None else theirs[k]
            wrong += not (x == y or abs(x - y) < 1 + .002 * (y % LOCKED))  # nav.ts adds up in 32 bits
    return wrong
