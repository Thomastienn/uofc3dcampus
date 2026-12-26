import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import type { NavEdge, NavGraph, NavNode } from "../../../../schema/floorplan";
import { merge, navigator, type Place, type Prefs } from "../nav.ts";
import { minutes, PRESETS } from "../prefs.ts";
import { buildingsReached, reachFrom, reachMinutes, stretches, upTo, type Reach } from "./search.ts";

const never = () => false;
const at = (n: NavNode): Place => ({ id: n.id, floorId: n.floorId, x: n.point[0], z: n.point[1] });
const prefs = (id: string) => PRESETS.find((p) => p.id === id)!.prefs;
const node = (id: string, kind: NavNode["kind"], floorId = "A/F1"): NavNode => ({ id, floorId, point: [0, 0], kind, ...(kind === "space" ? { spaceId: id } : {}), ...(kind === "exit" && { public: true as const }) });
const edge = (from: string, to: string, meters: number, more: Partial<NavEdge> = {}): NavEdge => ({ from, to, kind: "walk", meters, accessible: true, ...more });

/** For every node t of `to`: the reach's walk is the router's, and shows as in reach only when the router passes no card door or closed building.
 *  Two ways can cost the same to the centimetre and differ in length, and either is right: one in 50 may be such a pair. */
function same(nav: NavGraph, find: ReturnType<typeof navigator>, from: NavNode, to: NavNode[], p: Prefs, closed = new Set<string>()) {
  const r = reachFrom(find.prices(at(from), p)!, (b) => closed.has(b)), ix = new Map(nav.nodes.map((n, i) => [n.id, i]));
  const min = { slow: reachMinutes(r, "slow"), normal: reachMinutes(r, "normal") }, others: string[] = [];
  for (const t of to) {
    const v = ix.get(t.id)!, w = find(at(from), at(t), p, undefined, undefined, closed), say = `${from.id} to ${t.id}`;
    assert.equal(r.meters[v] < Infinity, !!w, say);
    if (!w) continue;
    assert.ok(Math.abs(r.cost[v] - w.cost) < 0.005 + w.cost * 1e-7, `${say} costs ${r.cost[v]}, the router ${w.cost}`); // the router's prices are 32-bit: 7 digits, so 6 cm past a card door
    if (Math.abs(r.meters[v] - w.meters) > 1e-6 || Math.abs(r.seconds[v] - w.seconds) > 1e-6 || Math.abs(r.outside[v] - w.outside) > 1e-6) {
      others.push(`${say}: ${[r.meters[v], r.seconds[v], r.outside[v]]}, the router ${[w.meters, w.seconds, w.outside]}`);
      continue;
    }
    assert.equal(!!r.barred[v], w.locked.length + w.closed.length > 0, say);
    for (const pace of ["slow", "normal"] as const) if (!r.barred[v]) assert.equal(Math.max(1, Math.round(min[pace][v])), minutes(w.meters, pace, w.seconds), say);
  }
  assert.ok(others.length <= to.length / 50, others.join("\n"));
  return r;
}

/** Two buildings and the ground between, with every case that is priced its own way. */
const campus: NavGraph = {
  nodes: [node("A/r1", "space"), node("A/r2", "space"), node("A/r3", "space"), node("A/office", "space"), node("A/c1", "corridor"), node("A/c2", "corridor"), node("A/c3", "corridor"),
    node("A/d", "door"), node("A/s1", "stair"), node("A/l1", "elevator"), node("A/x", "exit"), node("A/out", "exit"),
    node("A/s2", "stair", "A/F2"), node("A/l2", "elevator", "A/F2"), node("A/c4", "corridor", "A/F2"), node("A/r4", "space", "A/F2"),
    node("B/x", "exit", "B/F1"), node("B/x2", "exit", "B/F1"), node("B/c", "corridor", "B/F1"), node("B/r", "space", "B/F1"), node("B/lab", "space", "B/F1"),
    node("o1", "outdoor", "outdoor"), node("o2", "outdoor", "outdoor"), node("o3", "outdoor", "outdoor"), node("far", "outdoor", "outdoor")],
  edges: [edge("A/r1", "A/c1", 3), edge("A/c1", "A/c2", 41), edge("A/c2", "A/c3", 60),
    edge("A/c1", "A/r2", 30), edge("A/r2", "A/c2", 2), // two doors, one far from the start
    edge("A/c2", "A/r3", 4), edge("A/r3", "A/c3", 5), edge("A/r3", "A/office", 6, { room: true }), // a shortcut through r3; an office only off it
    edge("A/c1", "A/d", 1), edge("A/d", "A/r1", 1.5, { locked: true }),
    edge("A/c2", "A/s1", 2), edge("A/s1", "A/s2", 0, { kind: "stair", rise: 4, accessible: false }), edge("A/s2", "A/c4", 2),
    edge("A/c3", "A/l1", 2), edge("A/l1", "A/l2", 0, { kind: "elevator", rise: 4 }), edge("A/l2", "A/c4", 9), edge("A/c4", "A/r4", 7),
    edge("A/c3", "A/x", 1), edge("A/x", "o1", 5), edge("A/c1", "A/out", 1), edge("A/out", "o2", 3),
    edge("o1", "o2", 33), edge("o2", "o3", 88), edge("o1", "B/x", 21), edge("B/x", "B/c", 2), edge("o3", "B/x2", 2), edge("B/x2", "B/c", 6),
    edge("B/c", "B/r", 8), edge("B/c", "B/lab", 9, { locked: true }),
    edge("A/c4", "B/c", 70, { kind: "building_link", rise: -4 })],
};
campus.nodes.find((n) => n.id === "A/out")!.out = "exit";

test("the reach has the router's own walk to every node, from every node, Indoors on and off, buildings closed or not", () => {
  const find = navigator(campus);
  for (const from of campus.nodes)
    for (const { prefs: p } of PRESETS) for (const closed of [new Set<string>(), new Set(["B"])]) same(campus, find, from, campus.nodes, p, closed);
});

test("on the real campus graph the reach minutes at a node are the router's for that pair, Indoors on and off", () => {
  const dir = new URL("../../../../data/graph/", import.meta.url);
  const nav = merge(readdirSync(dir).filter((f) => f !== "inputs.json").map((f) => JSON.parse(readFileSync(new URL(f, dir), "utf8")) as NavGraph)), find = navigator(nav);
  const main = nav.nodes.filter((n) => /^(MS|ST|SS|ENG|TFDL|MSC)\//.test(n.id) || n.floorId === "outdoor");
  for (const [i, code] of ["MS", "TFDL", "ENG"].entries()) {
    const from = main.filter((n) => n.kind === "space" && n.id.startsWith(`${code}/`))[40 + i], to = main.filter((_, k) => k % 997 === i);
    assert.ok(to.length > 40);
    for (const id of ["best", "warm"]) same(nav, find, from, to, prefs(id), new Set(["SS"]));
  }
});

/** The shown minute along the line between a and b, at `x` of the way from a; Infinity where there is none. */
function shown(r: Reach, a: string, b: string, x: number) {
  const id = (v: number) => r.p.nodes[v].id;
  const s = stretches(r, reachMinutes(r, "normal"), "normal").flatMap((s) => {
    const y = id(s.a) === a && id(s.b) === b ? x : id(s.a) === b && id(s.b) === a ? 1 - x : -1;
    return y >= s.at && y <= s.till ? [s.from + ((s.to - s.from) * (y - s.at)) / (s.till - s.at || 1)] : [];
  });
  return Math.min(Infinity, ...s);
}

test("a line is timed from both its ends, so its middle is never shown nearer than it is", () => {
  // B and C are a minute from A each, and 160 m apart: the two walks on meet halfway, at 2 minutes
  const nav: NavGraph = { nodes: ["A", "B", "C"].map((id) => node(id, "corridor")), edges: [edge("A", "B", 80), edge("A", "C", 80), edge("B", "C", 160)] };
  const r = reachFrom(navigator(nav).prices(at(nav.nodes[0]), prefs("best"))!, never);
  assert.equal(shown(r, "A", "B", 0.5), 0.5);
  assert.deepEqual([shown(r, "B", "C", 0), shown(r, "B", "C", 0.25), shown(r, "B", "C", 0.5), shown(r, "B", "C", 1)], [1, 1.5, 2, 1]);
});

test("no line goes past a card door or into a building closed by then, or ends in a room; leaving is free", () => {
  const find = navigator(campus), from = (id: string, closedAt: Parameters<typeof reachFrom>[1] = never) => reachFrom(find.prices(at(campus.nodes.find((n) => n.id === id)!), prefs("best"))!, closedAt);
  const open = from("A/r1");
  assert.ok(shown(open, "o1", "B/x", 1) < 3 && shown(open, "A/c2", "A/c3", 0.5) < 2);
  assert.equal(shown(open, "B/c", "B/lab", 0.5), Infinity);
  assert.equal(shown(open, "B/c", "B/r", 0.5), Infinity);
  const shut = from("A/r1", (b) => b === "B");
  assert.equal(shown(shut, "B/x", "B/c", 0.5), Infinity);
  assert.ok(shown(shut, "o1", "B/x", 0.9) < 3);
  assert.ok(shown(from("B/r", (b) => b === "B"), "B/x", "B/c", 0.5) < 1);
  // closed is asked for the time of getting there: in by the near door, not by the far one a minute later
  const late = from("o3", (b, m) => b === "B" && m > 10);
  assert.ok(shown(late, "o3", "B/x2", 0.5) < 1 && shown(late, "B/x2", "B/c", 0.5) < Infinity);
});

test("a straight walk over open floor is timed but gets no line of its own", () => {
  const nav: NavGraph = { nodes: ["A", "B", "C"].map((id) => node(id, "corridor")), edges: [edge("A", "B", 80), edge("B", "C", 80), edge("A", "C", 80, { cut: true })] };
  const r = reachFrom(navigator(nav).prices(at(nav.nodes[0]), prefs("best"))!, never);
  assert.equal(shown(r, "A", "C", 0.5), Infinity);
  assert.equal(shown(r, "B", "C", 1), 1);
});

test("the buildings in reach, soonest first, and the slider's minutes as the route panel rounds them", () => {
  const r = reachFrom(navigator(campus).prices(at(campus.nodes[0]), prefs("best"))!, never), b = buildingsReached(r, reachMinutes(r, "normal"));
  assert.equal(b.length, 2);
  assert.ok(b[0] === 0 && b[1] > 0.5 && b[1] < 1);
  const shut = reachFrom(navigator(campus).prices(at(campus.nodes[0]), prefs("best"))!, (x) => x === "B");
  assert.equal(buildingsReached(shut, reachMinutes(shut, "normal")).length, 1, "its door is reached, the closed building is not");
  assert.equal(minutes(10.49 * 80, "normal"), 10);
  assert.ok(10.49 <= upTo(10) && 10.51 > upTo(10));
});
