import assert from "node:assert/strict";
import { test } from "node:test";
import type { NavEdge, NavGraph } from "../../../schema/floorplan";
import { graph, route } from "./alt.ts";
import { CLOSED, EMERGENCY, LOCKED, merge, navigator, nearest, nearestFew, NEVER_ROOMS, UNSURE, type Place, type Prefs } from "./nav.ts";
import { BEST } from "./prefs.ts";

const best: Prefs = { ...BEST, rooms: 2 };

const node = (id: string, floorId = "F1", x = 0, kind: "space" | "corridor" | "outdoor" | "elevator" | "door" = "space") => ({ id, floorId, point: [x, 0] as [number, number], kind });
const edge = (from: string, to: string, meters: number, more: Partial<NavEdge> = {}): NavEdge => ({ from, to, kind: "walk", meters, accessible: true, ...more });

const at = (id: string, floorId = "F1", x = 0) => ({ id, floorId, x, z: 0 });

test("navigator routes by space id, picks the cheaper way, null when cut off or nothing to snap to", () => {
  const nav: NavGraph = {
    nodes: [node("A"), node("B", "F1", 0, "corridor"), node("C"), node("D", "F2"), node("X", "F1", 99), node("E", "F1", 9, "corridor")],
    edges: [edge("A", "B", 1), edge("B", "D", 1), edge("A", "C", 5), edge("C", "D", 5), edge("B", "E", 3)],
  };
  const nav0 = navigator(nav), go = (a: Place, b: Place) => nav0(a, b, best);
  const r = go(at("A"), at("D", "F2"))!;
  assert.equal(r.meters, 2);
  assert.deepEqual(r.nodes.map((n) => n.id), ["A", "B", "D"]);
  assert.equal(go(at("A"), at("X")), null);
  // no node of its own: nearest corridor node on its floor (E at x 9, not room C or B)
  assert.deepEqual(go(at("A"), at("hall", "F1", 8))!.nodes.map((n) => n.id), ["A", "B", "E"]);
  assert.equal(go(at("A"), at("hall", "F9")), null);
});

test("a room no door joins to the rest is met at the corridor beside it, both ways, and the route says so", () => {
  const nav: NavGraph = {
    nodes: [node("a"), node("c1", "F1", 10, "corridor"), node("c2", "F1", 20, "corridor"), node("shut", "F1", 24), node("far", "F1", 60), node("up", "F2", 20)],
    edges: [edge("a", "c1", 10), edge("c1", "c2", 10)],
  };
  const find = navigator(nav), ids = (x: string, y: string) => find(at(x), at(y), best)?.nodes.map((n) => n.id);
  assert.deepEqual(ids("a", "shut"), ["a", "c1", "c2"]);
  assert.deepEqual(ids("shut", "a"), ["c2", "c1", "a"]);
  assert.equal(find(at("a"), at("shut"), best)!.short, true);
  assert.equal(find(at("a"), at("c2"), best)!.short, undefined);
  assert.equal(find(at("a"), at("far"), best), null); // no corridor near enough to stand in
  assert.equal(find(at("a"), at("up", "F2"), best), null); // nor on another floor
});

test("navigator snaps a map place to the nearest outdoor node", () => {
  const nav: NavGraph = {
    nodes: [node("A"), node("O1", "outdoor", 0, "outdoor"), node("O2", "outdoor", 50, "outdoor")],
    edges: [edge("A", "O1", 2), edge("O1", "O2", 50)],
  };
  assert.deepEqual(navigator(nav)(at("A"), at("", "outdoor", 45), best)!.nodes.map((n) => n.id), ["A", "O1", "O2"]);
});

test("merge joins graphs through link edges and drops links into graphs left out", () => {
  const a: NavGraph = { nodes: [node("A1"), node("A2")], edges: [edge("A1", "A2", 1)] };
  const b: NavGraph = { nodes: [node("B1")], edges: [] };
  const links: NavGraph = { nodes: [], edges: [edge("A2", "B1", 2), edge("A2", "C1", 1)] };
  assert.equal(navigator(merge([a, b, links]))(at("A1"), at("B1"), best)!.meters, 3);
  assert.equal(merge([a, links]).edges.length, 1);
});

test("prefs price the same edges: rooms and storeys on best, no stairs when step-free; meters stay true lengths", () => {
  // S1 -> S2: stair (18 s up) or elevator (39 s, and 6 m to reach); costs are metres, a second is 4/3 m; A -> B: through a room (2 m, costs 6) or along 5 m of corridor
  const nav: NavGraph = {
    nodes: [node("S1"), node("S2", "F2"), node("E1", "F1", 0, "elevator"), node("E2", "F2", 0, "elevator"),
      node("A", "F1", 0, "corridor"), node("B", "F1", 0, "corridor"), node("R")],
    edges: [edge("S1", "S2", 1, { kind: "stair", rise: 4, accessible: false }), edge("S1", "E1", 3), edge("E1", "E2", 0, { kind: "elevator", rise: 4 }),
      edge("E2", "S2", 3), edge("A", "R", 1, { room: true }), edge("R", "B", 1, { room: true }), edge("A", "B", 5)],
  };
  const go = navigator(nav);
  const stair = go(at("S1"), at("S2", "F2"), best)!;
  assert.deepEqual([stair.nodes.map((n) => n.id), stair.meters], [["S1", "S2"], 1]);
  assert.ok(Math.abs(stair.cost - (18 * 4) / 3) < 1e-4);
  const lift = go(at("S1"), at("S2", "F2"), { ...best, stairs: Infinity })!;
  assert.deepEqual([lift.nodes.map((n) => n.id), lift.meters], [["S1", "E1", "E2", "S2"], 6]);
  assert.ok(Math.abs(lift.cost - (6 + (39 * 4) / 3)) < 1e-4);
  assert.deepEqual(go(at("A"), at("B"), best)!.nodes.map((n) => n.id), ["A", "B"]); // corridor 5 < room 3 x 2
  assert.equal(go(at("A"), at("B"), best)!.meters, 5);
});

test("stairs are slower up than down; the elevator waits once a ride and stops more the higher it goes", () => {
  // one shaft L0..L5 (one hop a storey) and one stair S0..S5, both 1 m off corridor C on each floor
  const f = [0, 1, 2, 3, 4, 5];
  const nav: NavGraph = {
    nodes: f.flatMap((i) => [node(`C${i}`, `F${i}`, 0, "corridor"), node(`L${i}`, `F${i}`, 0, "elevator"), node(`S${i}`, `F${i}`, 0, "corridor")]),
    edges: f.flatMap((i) => [edge(`C${i}`, `L${i}`, 1), edge(`C${i}`, `S${i}`, 1),
      ...(i ? [edge(`L${i - 1}`, `L${i}`, 0, { kind: "elevator", rise: 4 }), edge(`S${i - 1}`, `S${i}`, 0, { kind: "stair", rise: 4, accessible: false })] : [])]),
  };
  const go = navigator(nav), ride = (a: number, b: number) => go(at(`C${a}`, `F${a}`), at(`C${b}`, `F${b}`), best)!;
  const way = (a: number, b: number) => [ride(a, b).nodes[1].id[0], ride(a, b).seconds];
  // stairs 18 s a storey up, 14 s down; elevator 35 s wait, 4 s a storey, a 10 s stop at 1 in 4 floors passed
  assert.deepEqual(way(0, 1), ["S", 18]); // elevator 39
  assert.deepEqual(way(0, 2), ["S", 36]); // elevator 45.5
  assert.deepEqual(way(0, 3), ["L", 35 + 12 + 5]); // stairs 54
  assert.deepEqual(way(4, 0), ["S", 56]); // elevator 58.5
  assert.deepEqual(way(5, 0), ["L", 35 + 20 + 10]); // stairs 70
  assert.equal(ride(0, 3).meters, 2);
});

test("a floor or two up, the elevator is worth its wait only when the stairs are well out of the way", () => {
  // the elevator is at the start and the end; the stairs are `far` m of corridor out of the way in all
  const up = (storeys: number, far: number) => {
    const f = Array.from({ length: storeys + 1 }, (_, i) => i);
    const nav: NavGraph = {
      nodes: f.flatMap((i) => [node(`C${i}`, `F${i}`, 0, "corridor"), node(`L${i}`, `F${i}`, 0, "elevator"), node(`S${i}`, `F${i}`, 0, "corridor")]),
      edges: f.flatMap((i) => [edge(`C${i}`, `L${i}`, 0), edge(`C${i}`, `S${i}`, far / 2),
        ...(i ? [edge(`L${i - 1}`, `L${i}`, 0, { kind: "elevator", rise: 4 }), edge(`S${i - 1}`, `S${i}`, 0, { kind: "stair", rise: 4, accessible: false })] : [])]),
    };
    return navigator(nav)(at("C0", "F0"), at(`C${storeys}`, `F${storeys}`), best)!.nodes[1].id[0];
  };
  assert.deepEqual([up(1, 20), up(1, 36)], ["S", "L"]); // the elevator takes 21 s more than the stairs: 28 m of walking
  assert.deepEqual([up(2, 8), up(2, 18)], ["S", "L"]); // 9.5 s: 13 m
});

test("a room's corridor doors count as through it, except the route's own rooms; Never still reaches a room behind another", () => {
  // C1 -> C2: 2 m across hall H (corridor doors only, no room flag) or 30 m of corridor; office O opens only off H
  const nav: NavGraph = {
    nodes: [node("C1", "F1", 0, "corridor"), node("C2", "F1", 0, "corridor"), node("M", "F1", 0, "corridor"), node("H"), node("O")],
    edges: [edge("C1", "H", 1), edge("H", "C2", 1), edge("C1", "M", 15), edge("M", "C2", 15), edge("H", "O", 1, { room: true })],
  };
  const go = navigator(nav), ids = (r: ReturnType<typeof go>) => r!.nodes.map((n) => n.id), never = { ...best, rooms: Infinity };
  assert.deepEqual(ids(go(at("C1"), at("C2"), { ...best, rooms: 0 })), ["C1", "H", "C2"]);
  assert.deepEqual(ids(go(at("C1"), at("C2"), never)), ["C1", "M", "C2"]);
  const into = go(at("C2"), at("H"), never)!; // own room: its door is plain walking
  assert.deepEqual([ids(into), into.cost], [["C2", "H"], 1]);
  assert.deepEqual(ids(go(at("C2"), at("O"), never)), ["C2", "H", "O"]); // only way in
});

test("avoiding outdoors takes a longer way inside over a shorter one outdoors", () => {
  const nav: NavGraph = {
    nodes: [node("A"), node("B"), node("O1", "outdoor", 0, "outdoor"), node("O2", "outdoor", 0, "outdoor"), node("C", "F1", 0, "corridor")],
    edges: [edge("A", "O1", 1), edge("O1", "O2", 8), edge("O2", "B", 1), edge("A", "C", 10), edge("C", "B", 10)],
  };
  const go = navigator(nav);
  assert.deepEqual(go(at("A"), at("B"), best)!.nodes.map((n) => n.id), ["A", "O1", "O2", "B"]);
  const r = go(at("A"), at("B"), { ...best, outdoor: 2 })!;
  assert.deepEqual([r.nodes.map((n) => n.id), r.meters, r.cost], [["A", "C", "B"], 20, 20]); // outdoors would cost 30
});

test("icy outdoor steps cost icy() times more, read on each query, so after snowfall the way goes round them", () => {
  const nav: NavGraph = {
    nodes: [node("A"), node("B"), node("O1", "outdoor", 0, "outdoor"), node("O2", "outdoor", 0, "outdoor"), node("C", "F1", 0, "corridor")],
    edges: [edge("A", "O1", 1), edge("O1", "O2", 8, { accessible: false }), edge("O2", "B", 1), edge("A", "C", 10), edge("C", "B", 10)],
  };
  let ice = 1;
  const go = navigator(nav, () => ice), ids = () => go(at("A"), at("B"), best)!.nodes.map((n) => n.id);
  assert.deepEqual(ids(), ["A", "O1", "O2", "B"]);
  ice = 3; // the steps now 24, the way round 20
  assert.deepEqual(ids(), ["A", "C", "B"]);
  ice = 1;
  assert.deepEqual(ids(), ["A", "O1", "O2", "B"]);
});

test("preferring outside takes a longer way outdoors over a shorter one inside, never cheaper than OUTSIDE_MIN", () => {
  const nav: NavGraph = {
    nodes: [node("A"), node("B"), node("O", "outdoor", 0, "outdoor"), node("C", "F1", 0, "corridor")],
    edges: [edge("A", "O", 8), edge("O", "B", 8), edge("A", "C", 5), edge("C", "B", 5)],
  };
  const go = navigator(nav), ids = (outdoor: number) => go(at("A"), at("B"), { ...best, outdoor })!.nodes.map((n) => n.id);
  assert.deepEqual(ids(0), ["A", "C", "B"]);
  assert.deepEqual(ids(-0.4), ["A", "O", "B"]); // 16 x 0.6 = 9.6 < 10
  assert.ok(Math.abs(go(at("A"), at("B"), { ...best, outdoor: -0.95 })!.cost - 16 / 9) < 1e-6); // clamped to 16 x OUTSIDE_MIN
  assert.deepEqual(ids(0.5), ["A", "C", "B"]); // back on the usual landmarks after prefer-outside
});

test("each pref tips the route at its ratio, Never drops the edges, and outside and stairs are counted", () => {
  // A -> B: 10 m outside, or 25 m inside; stairs S1 -> S2 (rise 4 up: 18 s, 24 m) or a 30 m ramp
  const nav: NavGraph = {
    nodes: [node("A"), node("B"), node("O", "outdoor", 0, "outdoor"), node("C", "F1", 0, "corridor"), node("S1"), node("S2", "F2"), node("M", "F1", 0, "corridor")],
    edges: [edge("A", "O", 5), edge("O", "B", 5), edge("A", "C", 25), edge("C", "B", 0),
      edge("S1", "S2", 0, { kind: "stair", rise: 4, accessible: false }), edge("S1", "M", 15), edge("M", "S2", 15)],
  };
  const go = navigator(nav), ids = (r: ReturnType<typeof go>) => r!.nodes.map((n) => n.id);
  const out = go(at("A"), at("B"), { ...best, outdoor: 1.4 })!; // 10 x 2.4 = 24 < 25
  assert.deepEqual([ids(out), out.outside], [["A", "O", "B"], 10]);
  assert.deepEqual(ids(go(at("A"), at("B"), { ...best, outdoor: 1.6 })), ["A", "C", "B"]); // 26 > 25
  assert.deepEqual(ids(go(at("A"), at("B"), { ...best, outdoor: Infinity })), ["A", "C", "B"]);
  const up = go(at("S1"), at("S2", "F2"), best)!;
  assert.deepEqual([ids(up), up.stairs], [["S1", "S2"], 1]);
  assert.deepEqual(ids(go(at("S1"), at("S2", "F2"), { ...best, stairs: 1.6 })), ["S1", "M", "S2"]); // 24 x 2.6 > 30
  // a 0 m outdoor edge on Never is dropped, not NaN
  const lone: NavGraph = { nodes: [node("A"), node("O", "outdoor", 0, "outdoor")], edges: [edge("A", "O", 0)] };
  assert.equal(navigator(lone)(at("A"), at("O", "outdoor"), { ...best, outdoor: Infinity }), null);
});

test("a link or exit that climbs costs its rise like stairs and is dropped step-free; one with no rise is plain walking", () => {
  // A -> B: a 2 m building_link climbing 4.6 m (2 + 4/3 x 4.5 s x 4.6 = 29.6), or 30 m round by an exit and a walkway
  const nav: NavGraph = {
    nodes: [node("A", "F1", 0, "corridor"), node("B", "G1", 0, "corridor"), node("X", "F1", 0, "corridor"), node("O", "outdoor", 0, "outdoor")],
    edges: [edge("A", "B", 2, { kind: "building_link", rise: 4.6, accessible: false }),
      edge("A", "X", 5), edge("X", "O", 5, { rise: 0.3 }), edge("O", "B", 20)],
  };
  const go = navigator(nav), ids = (r: ReturnType<typeof go>) => r!.nodes.map((n) => n.id);
  const link = go(at("A"), at("B", "G1"), best)!;
  assert.deepEqual([ids(link), link.meters], [["A", "B"], 2]);
  assert.ok(Math.abs(link.cost - (2 + (18 * 4.6) / 3)) < 1e-4);
  const free = go(at("A"), at("B", "G1"), { ...best, stairs: Infinity })!; // 5 + (5 + 4/3 x 4.5 s x 0.3) + 20
  assert.deepEqual(ids(free), ["A", "X", "O", "B"]);
  assert.ok(Math.abs(free.cost - 31.8) < 1e-4);
});

test("landmarks built once stay exact: same costs as plain Dijkstra on every prefs, in any order", () => {
  // random grid, some outdoor, some rooms, some stairs; one navigator reused across prefs vs Dijkstra priced here
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const W = 12, nodes = Array.from({ length: W * W }, (_, i) => node(`n${i}`, rnd() < 0.3 ? "outdoor" : "F1", i % W, "corridor"));
  const edges: NavEdge[] = [];
  for (let i = 0; i < W * W; i++)
    for (const j of [i + 1, i + W])
      if (j < W * W && (j !== i + 1 || j % W) && rnd() < 0.8)
        edges.push(rnd() < 0.15 ? edge(`n${i}`, `n${j}`, 0, { kind: "stair", rise: 1 + rnd() * 4, accessible: false })
          : edge(`n${i}`, `n${j}`, 1 + rnd() * 9, rnd() < 0.2 ? { room: true } : {}));
  const nav: NavGraph = { nodes, edges }, shared = navigator(nav), out = (id: string) => nodes[+id.slice(1)].floorId === "outdoor";
  const none = { k: 0, node: new Uint32Array(0), dist: new Float32Array(0) };
  const ks = [0, 0.3, 2, 8, Infinity], kOut = [...ks, -0.2, -8 / 9]; // only outdoor goes negative (prefer outside)
  for (let q = 0; q < 70; q++) {
    const p: Prefs = { ...best, outdoor: kOut[q % 7], stairs: ks[(q * 3) % 5], rooms: ks[(q * 7) % 5] };
    const w = edges.flatMap((e): [number, number, number, number][] => {
      const x = (e.room ? 1 + Math.min(p.rooms, NEVER_ROOMS) : 1) * (e.accessible ? 1 : 1 + p.stairs) * (out(e.from) || out(e.to) ? 1 + p.outdoor : 1);
      const [up, down] = e.kind === "stair" ? [6 * e.rise!, (14 / 3) * e.rise!] : [e.meters, e.meters]; // s a metre: 4.5 up, 3.5 down
      return x === Infinity ? [] : [[+e.from.slice(1), +e.to.slice(1), up * x, down * x]];
    });
    const s = Math.floor(rnd() * W * W), t = Math.floor(rnd() * W * W);
    const x = shared(at(`n${s}`), at(`n${t}`), p)?.cost ?? null, g = graph(W * W, w.map(([a, b, c]) => [a, b, c]));
    g.w.forEach((_, k) => (g.w[k] = w[g.id[k]][g.to[k] === w[g.id[k]][1] ? 2 : 3]));
    const y = route(g, none, s, t)?.cost ?? null;
    if (x === null || y === null) assert.equal(x, y);
    else assert.ok(Math.abs(x - y) < 1e-3 * (1 + y), `${x} vs ${y}`);
  }
});

test("a route goes round avoided edges; with no other way it walks them and says it is stuck, but not for its own first or last few metres", () => {
  // room R - door d - corridor A - B - C - D 60 m, and round B - C by E; room S off D
  const c = (id: string, x: number) => node(id, "F1", x, "corridor");
  const nav: NavGraph = {
    nodes: [node("R"), node("d", "F1", 0, "door"), c("A", 0), c("B", 20), c("C", 40), c("D", 60), c("E", 30), node("S", "F1", 60)],
    edges: [edge("R", "d", 9), edge("d", "A", 2), edge("A", "B", 20), edge("B", "C", 20), edge("C", "D", 20), edge("B", "E", 90), edge("E", "C", 90), edge("D", "S", 9)],
  };
  const go = navigator(nav), way = (from: string, to: string, ...avoid: number[]) => {
    const r = go(at(from), at(to), best, new Set(avoid.map((i) => nav.edges[i])))!;
    return [r.nodes.map((n) => n.id).join(""), !!r.stuck];
  };
  assert.deepEqual(way("A", "D"), ["ABCD", false]);
  assert.deepEqual(way("A", "D", 3), ["ABECD", false]);
  assert.deepEqual(way("A", "D", 3, 4), ["ABECD", true]); // no other way to D
  assert.deepEqual(way("A", "D", 2), ["ABCD", true]); // nor out of A
  assert.deepEqual(way("R", "S", 0, 1, 3, 7), ["RdABECDS", false]); // no way out of a room but by its door, nor into one
});

test("a walker who turned back starts where they stand, first back to the node behind them", () => {
  const nav: NavGraph = { nodes: [0, 50, 100].map((x, i) => node("ABC"[i], "outdoor", x, "outdoor")), edges: [edge("A", "B", 50), edge("B", "C", 50)] };
  const back = navigator(nav)({ ...at("", "outdoor", 90), first: "B" }, at("A"), best)!; // nearest is C
  assert.deepEqual(back.nodes.map((n) => [n.id, n.point[0]]), [["B~", 90], ["B", 50], ["A", 0]]);
  assert.deepEqual([back.meters, back.outside], [90, 90]);
});

test("a corridor not mapped as public costs double on a floor where others are", () => {
  const c = (id: string, x: number) => node(id, "F1", x, "corridor");
  const nav: NavGraph = { nodes: [c("A", 0), c("B", 10), c("C", 20)], edges: [edge("A", "C", 30), edge("A", "B", 20, { public: true }), edge("B", "C", 20, { public: true })] };
  assert.deepEqual(navigator(nav)(at("A"), at("C"), best)!.nodes.map((n) => n.id), ["A", "B", "C"]); // 40 m public beats 30 m unknown
  nav.edges[0].meters = 19; // under half: the unknown corridor is still taken
  assert.deepEqual(navigator(nav)(at("A"), at("C"), best)!.nodes.map((n) => n.id), ["A", "C"]);
  for (const e of nav.edges) delete e.public; // nothing mapped on the floor: no corridor is priced up
  assert.equal(navigator(nav)(at("A"), at("C"), best)!.cost, 19);
});

test("the sidewalk is taken over the road beside it, and the road where the sidewalk is much the longer way or there is none", () => {
  const nodes = ["A", "S", "B"].map((id, i) => node(id, "outdoor", i * 50, "outdoor")), ways = { 1: { highway: "tertiary" }, 2: { highway: "footway", footway: "sidewalk" } };
  const road = edge("A", "B", 100, { way: 1 }), beside = (m: number) => [edge("A", "S", m / 2, { way: 2 }), edge("S", "B", m / 2, { way: 2 })];
  const ids = (edges: NavEdge[]) => navigator({ nodes, edges, ways })(at("A", "outdoor"), at("B", "outdoor"), best)!.nodes.map((n) => n.id).join("");
  assert.equal(ids([road, ...beside(120)]), "ASB");
  assert.equal(ids([road, ...beside(200)]), "AB");
  assert.equal(ids([road]), "AB");
});

test("a locked door is walked round, and still taken when the destination is behind it", () => {
  const c = (id: string, x: number) => node(id, "F1", x, "corridor");
  const nav: NavGraph = {
    nodes: [c("A", 0), c("B", 10), c("C", 20), { ...c("X", 5), kind: "exit" as const }, node("R")],
    edges: [edge("A", "X", 1, { locked: true }), edge("X", "C", 1), edge("A", "B", 50), edge("B", "C", 50), edge("X", "R", 1)],
  };
  const go = navigator(nav);
  const round = go(at("A"), at("C"), best)!;
  assert.deepEqual(round.nodes.map((n) => n.id), ["A", "B", "C"]);
  assert.deepEqual(round.locked, []);
  const through = go(at("A"), at("R"), best)!; // 1 m through the door beats 101 m round it only in metres
  assert.deepEqual(through.nodes.map((n) => n.id), ["A", "B", "C", "X", "R"]);
  nav.edges[1].locked = true; // no way round: the locked door is taken and named
  const behind = navigator(nav)(at("A"), at("R"), best)!;
  assert.deepEqual(behind.locked.map((n) => n.id), ["X"]);
  assert.ok(behind.cost >= LOCKED);
});

/** Building AD between two walkway nodes: exits e1 (onto osm/1) and e2 (onto osm/2), corridor c between them; 200 m round outside. */
const building = (locked: boolean): NavGraph => ({
  nodes: [node("osm/1", "outdoor", 0, "outdoor"), node("osm/2", "outdoor", 10, "outdoor"), node("AD/F1/c", "AD/F1", 5, "corridor"),
    { ...node("AD/F1/e1", "AD/F1", 1), kind: "exit", public: true }, { ...node("AD/F1/e2", "AD/F1", 9), kind: "exit", public: true }, node("AD/F1/r", "AD/F1", 5),
    node("SS/F1/a", "SS/F1", 20, "corridor")],
  edges: [edge("osm/1", "AD/F1/e1", 0), edge("AD/F1/e1", "AD/F1/c", 4, { locked: locked || undefined }), edge("AD/F1/c", "AD/F1/e2", 4, { locked: locked || undefined }),
    edge("AD/F1/e2", "osm/2", 0), edge("osm/1", "osm/2", 200), edge("AD/F1/c", "AD/F1/r", 1),
    edge("SS/F1/a", "AD/F1/c", 3, { kind: "building_link", toBuildingId: "AD", locked: locked || undefined }), edge("SS/F1/a", "osm/2", 10)],
});

test("a card door at an exit or into a sealed building is one way: going in needs the card, going out is free", () => {
  const go = navigator(building(true));
  const inside = go(at("osm/1", "outdoor"), at("AD/F1/r", "AD/F1"), best)!;
  assert.ok(inside.cost >= LOCKED);
  assert.deepEqual(inside.locked.map((n) => n.id), ["AD/F1/e1"]);
  const out = go(at("AD/F1/r", "AD/F1"), at("osm/1", "outdoor"), best)!;
  assert.ok(out.cost < LOCKED);
  assert.deepEqual(out.locked, []);
  // the link into sealed AD needs the card one way only
  assert.ok(go(at("SS/F1/a", "SS/F1"), at("AD/F1/r", "AD/F1"), best)!.cost >= LOCKED);
  assert.deepEqual(go(at("AD/F1/r", "AD/F1"), at("SS/F1/a", "SS/F1"), best)!.nodes.map((n) => n.id), ["AD/F1/r", "AD/F1/c", "SS/F1/a"]);
  // so does a stair the two share, here the one way between them
  const shared = building(true), [stair] = shared.edges.splice(6);
  shared.edges.push({ ...stair, kind: "stair", rise: 4, accessible: false });
  const up = navigator(shared)(at("SS/F1/a", "SS/F1"), at("AD/F1/r", "AD/F1"), best)!;
  assert.deepEqual([up.cost >= LOCKED, up.entries.map((e) => e.b), up.stairs], [true, ["AD"], 1]);
  assert.ok(navigator(shared)(at("AD/F1/r", "AD/F1"), at("SS/F1/a", "SS/F1"), best)!.cost < LOCKED);
});

test("an exit that only lets people out is left by, never gone in by; an emergency exit only when it saves more than EMERGENCY", () => {
  const nav = building(false), e1 = nav.nodes.find((n) => n.id === "AD/F1/e1")!;
  const r = at("AD/F1/r", "AD/F1"), osm1 = at("osm/1", "outdoor"); // by e1: 5 m; by e2 and round outside: 205 m
  e1.out = "exit";
  assert.equal(navigator(nav)(r, osm1, best)!.meters, 5);
  assert.deepEqual(navigator(nav)(osm1, r, best)!.nodes.map((n) => n.id), ["osm/1", "osm/2", "AD/F1/e2", "AD/F1/c", "AD/F1/r"]);
  e1.out = "emergency";
  const cut = navigator(nav)(r, osm1, best)!;
  assert.deepEqual([cut.meters, cut.emergency.map((n) => n.id), cut.locked], [5, ["AD/F1/e1"], []]);
  nav.edges.find((e) => e.from === "osm/1" && e.to === "osm/2")!.meters = EMERGENCY - 10; // saves less: the plain door
  const plain = navigator(nav)(r, osm1, best)!;
  assert.deepEqual([plain.nodes.at(-2)!.id, plain.emergency], ["osm/2", []]);
  nav.edges = nav.edges.filter((e) => e.from !== "AD/F1/e2" && e.kind !== "building_link"); // nothing but the way out left
  assert.equal(navigator(nav)(osm1, r, best), null);
});

test("an outside door no source shows to be public is gone in by only when it saves more than UNSURE, and named; out of it is free", () => {
  const nav = building(false), r = at("AD/F1/r", "AD/F1"), osm1 = at("osm/1", "outdoor"); // in by e1: 5 m; round outside and in by e2
  const round = nav.edges.find((e) => e.from === "osm/1" && e.to === "osm/2")!;
  round.meters = 2 * UNSURE;
  delete nav.nodes.find((n) => n.id === "AD/F1/e1")!.public;
  const near = navigator(nav)(osm1, r, best)!;
  assert.deepEqual([near.unsure.map((n) => n.id), near.locked, near.cost], [["AD/F1/e1"], [], 5 + UNSURE]);
  assert.deepEqual(navigator(nav)(osm1, r, best, undefined, undefined, new Set(["AD"]))!.closed, ["AD"]); // closed as well: both are said
  round.meters = 600; // a long way round on campus: still the door known to be open
  const known = navigator(nav)(osm1, r, best)!;
  assert.deepEqual([known.nodes.map((n) => n.id), known.unsure], [["osm/1", "osm/2", "AD/F1/e2", "AD/F1/c", "AD/F1/r"], []]);
  const out = navigator(nav)(r, osm1, best)!;
  assert.deepEqual([out.meters, out.cost, out.unsure], [5, 5, []]);
});

test("a locked gate on a walkway is walked round, and named when there is no other way", () => {
  const out = (id: string, x: number) => node(id, "outdoor", x, "outdoor"), nav: NavGraph = {
    nodes: [out("osm/1", 0), { ...out("osm/2", 5), osm: { barrier: "gate", access: "private" } }, out("osm/3", 10)],
    edges: [edge("osm/1", "osm/2", 5), edge("osm/2", "osm/3", 5, { locked: true }), edge("osm/1", "osm/3", 300)] };
  const go = () => navigator(nav)(at("osm/1", "outdoor"), at("osm/3", "outdoor"), best)!;
  assert.deepEqual([go().meters, go().locked], [300, []]);
  nav.edges.pop();
  assert.deepEqual(go().locked.map((n) => n.id), ["osm/2"]);
});

test("a staff room's door needs the card going in, not coming out", () => {
  const nav: NavGraph = { nodes: [node("c", "F1", 0, "corridor"), node("d", "F1", 1, "door"), { ...node("V", "F1", 2), spaceId: "V" }],
    edges: [edge("c", "d", 1), edge("d", "V", 1, { locked: true }), edge("V", "e", 1, { locked: true }), edge("e", "c2", 1)] };
  nav.nodes.push(node("e", "F1", 3, "door"), node("c2", "F1", 4, "corridor"));
  const go = navigator(nav);
  assert.equal(go(at("c"), at("V"), best)!.locked.length, 1);
  assert.deepEqual([go(at("V"), at("c"), best)!.locked, go(at("V"), at("c"), best)!.cost], [[], 2]);
  assert.ok(go(at("c"), at("c2"), best)!.cost >= 2 * LOCKED); // cutting through it is no bargain: both its doors count
});

test("a closed building is walked round, left for free, and still gone into when the destination is inside", () => {
  const go = navigator(building(false)), shut = new Set(["AD"]);
  const open = go(at("osm/1", "outdoor"), at("osm/2", "outdoor"), best)!;
  assert.deepEqual(open.nodes.map((n) => n.id), ["osm/1", "AD/F1/e1", "AD/F1/c", "AD/F1/e2", "osm/2"]);
  assert.deepEqual(open.entries, [{ b: "AD", meters: 4, seconds: 0 }]);
  assert.deepEqual(open.closed, []);
  assert.deepEqual(go(at("osm/1", "outdoor"), at("osm/2", "outdoor"), best, undefined, undefined, shut)!.nodes.map((n) => n.id), ["osm/1", "osm/2"]);
  const out = go(at("AD/F1/r", "AD/F1"), at("osm/2", "outdoor"), best, undefined, undefined, shut)!;
  assert.ok(out.cost < CLOSED);
  assert.deepEqual(out.entries, []);
  const into = go(at("osm/1", "outdoor"), at("AD/F1/r", "AD/F1"), best, undefined, undefined, shut)!;
  assert.ok(into.cost >= CLOSED);
  assert.deepEqual(into.closed, ["AD"]);
});

test("nearest ranks by the walk, not the straight line: the car park beside the room across a wall is the farther one", () => {
  // the room R is at x 0. Lot "near" is 10 m away on the map but its walk goes round the building (200 m);
  // lot "far" is 60 m away with a straight walkway to the door; lot "cut off" has no way in at all
  const out = (id: string, x: number) => node(id, "outdoor", x, "outdoor");
  const nav: NavGraph = {
    nodes: [node("R"), node("door", "F1", 5, "corridor"), out("near", 10), out("far", 60), out("island", 30), out("round", 200)],
    edges: [edge("R", "door", 5), edge("door", "far", 55), edge("near", "round", 100), edge("round", "far", 45)],
  };
  const find = navigator(nav), lots = [{ name: "near", x: 10 }, { name: "far", x: 60 }, { name: "cut off", x: 30 }];
  const ranked = nearest(lots, (l) => find(at("", "outdoor", l.x), at("R"), best));
  assert.deepEqual(ranked.map((r) => [r.place.name, r.walk.meters]), [["far", 60], ["near", 205]]);
  // stairs on the short way: step-free Prefs rank the lot with the longer flat walk first
  const steps: NavGraph = { nodes: [node("R"), out("a", 10), out("b", 80)], edges: [edge("a", "R", 10, { kind: "stair", accessible: false, rise: 4 }), edge("b", "R", 80)] };
  const f2 = navigator(steps), two = [{ x: 10 }, { x: 80 }], by = (p: Prefs) => nearest(two, (l) => f2(at("", "outdoor", l.x), at("R"), p)).map((r) => r.place.x);
  assert.deepEqual([by(best), by({ ...best, stairs: Infinity })], [[10, 80], [80]]);
});

test("nearest washroom from an upper floor: the one down the corridor, not the one straight below; step-free Prefs change the order", () => {
  // The user is in room R on floor 2 (x 0). Washroom "below" is right under R on floor 1, but the only stairs are 60 m
  // down the corridor and 60 m back. Washroom "along" is 40 m down the floor 2 corridor. Washroom "up" is one storey up
  // the stairs beside R (floor 3); the elevator to it is 100 m away.
  const hall = (id: string, floorId: string, x: number) => node(id, floorId, x, "corridor");
  const nav: NavGraph = {
    nodes: [node("R", "F2"), hall("h2", "F2", 0), hall("h2far", "F2", 60), hall("h2lift", "F2", 100), node("along", "F2", 40),
      hall("h1far", "F1", 60), hall("h1", "F1", 0), node("below", "F1", 0),
      hall("h3", "F3", 0), hall("h3lift", "F3", 100), node("up", "F3", 2), node("L2", "F2", 100, "elevator"), node("L3", "F3", 100, "elevator")],
    edges: [edge("R", "h2", 2), edge("h2", "along", 40), edge("along", "h2far", 20), edge("h2far", "h2lift", 40),
      edge("h2far", "h1far", 5, { kind: "stair", rise: -4, accessible: false }), edge("h1far", "h1", 60), edge("h1", "below", 2),
      edge("h2", "h3", 5, { kind: "stair", rise: 4, accessible: false }), edge("h3", "up", 2),
      edge("h2lift", "L2", 1), edge("L2", "L3", 0, { kind: "elevator", rise: 4 }), edge("L3", "h3lift", 1), edge("h3lift", "h3", 100)],
  };
  const find = navigator(nav), from = at("R", "F2");
  const washrooms = [{ name: "below", floorId: "F1", x: 0 }, { name: "along", floorId: "F2", x: 40 }, { name: "up", floorId: "F3", x: 2 }];
  let walked = 0;
  const rank = (p: Prefs, n = 3) => nearestFew(washrooms, (w) => Math.abs(w.x - from.x), (w) => (walked++, find(from, at(w.name, w.floorId, w.x), p)), n).map((r) => r.place.name);
  // straight line: below (0 m), up (2 m), along (40 m). By the walk: up the stairs (28 m), along (42 m), below (last)
  assert.deepEqual(rank(best), ["up", "along", "below"]);
  // step-free: the stairs are out, so "up" is 200 m round by the elevator and "below" has no way at all
  assert.deepEqual(rank({ ...best, stairs: Infinity }), ["along", "up"]);
  // only the nearest asked for: "along" is not walked to once "up" costs less than its straight line
  walked = 0;
  assert.deepEqual([rank(best, 1), walked], [["up"], 2]);
});
