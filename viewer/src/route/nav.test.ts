import assert from "node:assert/strict";
import { test } from "node:test";
import type { NavEdge, NavGraph } from "../../../schema/floorplan";
import { graph, route } from "./alt.ts";
import { merge, navigator, NEVER_ROOMS, type Place, type Prefs } from "./nav.ts";

const best: Prefs = { outdoor: 0, stairs: 0, rooms: 2 };

const node = (id: string, floorId = "F1", x = 0, kind: "space" | "corridor" | "outdoor" | "elevator" = "space") => ({ id, floorId, point: [x, 0] as [number, number], kind });
const edge = (from: string, to: string, meters: number, more: Partial<NavEdge> = {}): NavEdge => ({ from, to, kind: "walk", meters, accessible: true, ...more });

const at = (id: string, floorId = "F1", x = 0) => ({ id, floorId, x, z: 0 });

test("navigator routes by space id, picks the cheaper way, null when cut off or nothing to snap to", () => {
  const nav: NavGraph = {
    nodes: [node("A"), node("B", "F1", 0, "corridor"), node("C"), node("D", "F2"), node("X"), node("E", "F1", 9, "corridor")],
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
  // S1 -> S2: stair (rise 4: 12) or elevator (rise 4: 5, plus 20 waiting, but 6 m to reach); A -> B: through a room (2 m, costs 6) or along 5 m of corridor
  const nav: NavGraph = {
    nodes: [node("S1"), node("S2", "F2"), node("E1", "F1", 0, "elevator"), node("E2", "F2", 0, "elevator"),
      node("A", "F1", 0, "corridor"), node("B", "F1", 0, "corridor"), node("R")],
    edges: [edge("S1", "S2", 1, { kind: "stair", rise: 4, accessible: false }), edge("S1", "E1", 3), edge("E1", "E2", 0, { kind: "elevator", rise: 4 }),
      edge("E2", "S2", 3), edge("A", "R", 1, { room: true }), edge("R", "B", 1, { room: true }), edge("A", "B", 5)],
  };
  const go = navigator(nav);
  const stair = go(at("S1"), at("S2", "F2"), best)!;
  assert.deepEqual([stair.nodes.map((n) => n.id), stair.cost, stair.meters], [["S1", "S2"], 12, 1]);
  const lift = go(at("S1"), at("S2", "F2"), { ...best, stairs: Infinity })!;
  assert.deepEqual([lift.nodes.map((n) => n.id), lift.cost, lift.meters], [["S1", "E1", "E2", "S2"], 31, 6]);
  assert.deepEqual(go(at("A"), at("B"), best)!.nodes.map((n) => n.id), ["A", "B"]); // corridor 5 < room 3 x 2
  assert.equal(go(at("A"), at("B"), best)!.meters, 5);
});

test("the elevator wait is paid once a ride: stairs for a storey or two, the elevator from three up", () => {
  // one shaft L0..L3 (one hop a storey) and one stair S0..S3, both 1 m off corridor C on each floor
  const f = [0, 1, 2, 3];
  const nav: NavGraph = {
    nodes: f.flatMap((i) => [node(`C${i}`, `F${i}`, 0, "corridor"), node(`L${i}`, `F${i}`, 0, "elevator"), node(`S${i}`, `F${i}`, 0, "corridor")]),
    edges: f.flatMap((i) => [edge(`C${i}`, `L${i}`, 1), edge(`C${i}`, `S${i}`, 1),
      ...(i ? [edge(`L${i - 1}`, `L${i}`, 0, { kind: "elevator", rise: 4 }), edge(`S${i - 1}`, `S${i}`, 0, { kind: "stair", rise: 4, accessible: false })] : [])]),
  };
  const go = navigator(nav), up = (n: number) => go(at("C0", "F0"), at(`C${n}`, `F${n}`), best)!;
  assert.deepEqual([up(1).nodes[1].id, up(1).cost], ["S0", 2 + 12]);
  assert.deepEqual([up(2).nodes[1].id, up(2).cost], ["S0", 2 + 24]);
  assert.deepEqual([up(3).nodes[1].id, up(3).cost], ["L0", 2 + 20 + 15]); // stairs 38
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
  // A -> B: 10 m outside, or 25 m inside; stairs S1 -> S2 (rise 4: 12) or a 30 m ramp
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
  assert.deepEqual(ids(go(at("S1"), at("S2", "F2"), { ...best, stairs: 1.6 })), ["S1", "M", "S2"]); // 12 x 2.6 > 30
  // a 0 m outdoor edge on Never is dropped, not NaN
  const lone: NavGraph = { nodes: [node("A"), node("O", "outdoor", 0, "outdoor")], edges: [edge("A", "O", 0)] };
  assert.equal(navigator(lone)(at("A"), at("O", "outdoor"), { ...best, outdoor: Infinity }), null);
});

test("a link or exit that climbs costs its rise like stairs and is dropped step-free; one with no rise is plain walking", () => {
  // A -> B: a 2 m building_link climbing 4.6 m (2 + 3 x 4.6 = 15.8), or 20 m round by an exit and a walkway
  const nav: NavGraph = {
    nodes: [node("A", "F1", 0, "corridor"), node("B", "G1", 0, "corridor"), node("X", "F1", 0, "corridor"), node("O", "outdoor", 0, "outdoor")],
    edges: [edge("A", "B", 2, { kind: "building_link", rise: 4.6, accessible: false }),
      edge("A", "X", 5), edge("X", "O", 5, { rise: 0.3 }), edge("O", "B", 10)],
  };
  const go = navigator(nav), ids = (r: ReturnType<typeof go>) => r!.nodes.map((n) => n.id);
  const link = go(at("A"), at("B", "G1"), best)!;
  assert.deepEqual([ids(link), link.meters], [["A", "B"], 2]);
  assert.ok(Math.abs(link.cost - 15.8) < 1e-4);
  const free = go(at("A"), at("B", "G1"), { ...best, stairs: Infinity })!; // 5 + (5 + 0.9) + 10
  assert.deepEqual(ids(free), ["A", "X", "O", "B"]);
  assert.ok(Math.abs(free.cost - 20.9) < 1e-4);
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
    const p: Prefs = { outdoor: kOut[q % 7], stairs: ks[(q * 3) % 5], rooms: ks[(q * 7) % 5] };
    const w = edges.flatMap((e): [number, number, number][] => {
      const x = (e.room ? 1 + Math.min(p.rooms, NEVER_ROOMS) : 1) * (e.accessible ? 1 : 1 + p.stairs) * (out(e.from) || out(e.to) ? 1 + p.outdoor : 1);
      return x === Infinity ? [] : [[+e.from.slice(1), +e.to.slice(1), (e.kind === "stair" ? 3 * e.rise! : e.meters) * x]];
    });
    const s = Math.floor(rnd() * W * W), t = Math.floor(rnd() * W * W);
    const x = shared(at(`n${s}`), at(`n${t}`), p)?.cost ?? null, y = route(graph(W * W, w), none, s, t)?.cost ?? null;
    if (x === null || y === null) assert.equal(x, y);
    else assert.ok(Math.abs(x - y) < 1e-3 * (1 + y), `${x} vs ${y}`);
  }
});

test("avoided nodes price the edges between them up, so the route goes around; still a route when there is no other way", () => {
  // A -> B -> D is 2 m; A -> C -> D is 10 m; B -> E a dead end
  const nav: NavGraph = {
    nodes: [node("A"), node("B", "F1", 0, "corridor"), node("C"), node("D"), node("E")],
    edges: [edge("A", "B", 1), edge("B", "D", 1), edge("A", "C", 5), edge("C", "D", 5), edge("B", "E", 1)],
  };
  const go = navigator(nav), ids = (avoid: string[], to = "D") => go(at("A"), at(to), best, new Set(avoid))!.nodes.map((n) => n.id);
  assert.deepEqual(ids([]), ["A", "B", "D"]);
  assert.deepEqual(ids(["A", "B"]), ["A", "C", "D"]);
  assert.deepEqual(ids(["B"]), ["A", "B", "D"]); // one node is no edge: nothing avoided
  assert.deepEqual(ids(["B", "E"], "E"), ["A", "B", "E"]);
});
