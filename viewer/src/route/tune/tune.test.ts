import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import type { NavEdge, NavGraph, NavNode, OsmTags } from "../../../../schema/floorplan";
import { merge, navigator, PREFS, type Prefs } from "../nav.ts";
import { BEST, PRESETS, SLIDER_MAX, toK } from "../prefs.ts";
import { aroundEdges } from "./around.ts";
import { against } from "./effect.ts";
import { KNOBS, tuned } from "./knobs.ts";
import { TUNES } from "./prices.ts";

const node = (id: string, more: Partial<NavNode> = {}): NavNode => ({ id, floorId: "outdoor", point: [0, 0], kind: "outdoor", ...more });
const walk = (from: string, to: string, meters: number, more: Partial<NavEdge> = {}): NavEdge => ({ from, to, kind: "walk", meters, accessible: true, ...more });
const foot = { highway: "footway" };
type Way = { m: number; tags?: OsmTags; at?: Partial<NavNode>; walk?: Partial<NavEdge> };
/** A to B by S, the short way, or by L, the long one: m metres each half. */
const fork = (s: Way, l: Way, ends: Partial<NavNode> = {}): NavGraph => ({
  nodes: [node("A", ends), node("B", ends), node("S", s.at), node("L", l.at)],
  edges: [walk("A", "S", s.m, { way: 1, ...s.walk }), walk("S", "B", s.m, { way: 1, ...s.walk }), walk("A", "L", l.m, { way: 2, ...l.walk }), walk("L", "B", l.m, { way: 2, ...l.walk })],
  ways: { 1: { ...foot, ...s.tags }, 2: { ...foot, ...l.tags } },
});
const via = (nav: NavGraph, p: Partial<Prefs>, height?: (n: NavNode) => number, from = "A", to = "B") => {
  const place = (id: string) => ({ id, floorId: "", x: 0, z: 0 });
  return navigator(nav, undefined, height)(place(from), place(to), { ...BEST, ...p })?.nodes.map((n) => n.id).join(" ");
};
/** BEST takes the short way, the tune the long one, and the short one again when it is the only way. */
function steers(nav: NavGraph, key: keyof Prefs, height?: (n: NavNode) => number) {
  assert.equal(via(nav, {}, height), "A S B", `${key} at 0`);
  assert.equal(via(nav, { [key]: toK(1) }, height), "A L B", `${key} at 800%`);
  assert.equal(via({ ...nav, edges: nav.edges.slice(0, 2) }, { [key]: Infinity }, height), "A S B", `${key} on Never, no other way`);
}

test("roads and rough or informal paths are gone round, and still walked when there is no other way", () => {
  steers(fork({ m: 20, tags: { highway: "service" } }, { m: 40 }), "roads");
  const near = fork({ m: 20, tags: { highway: "service" } }, { m: 25 }); // the road is a fifth shorter: not enough, but where a road is as good as a path
  assert.deepEqual([via(near, {}), via(near, { roads: toK(-1) }), via(near, { roads: toK(-1), outdoor: toK(-1) })], ["A L B", "A S B", "A S B"]);
  steers(fork({ m: 20, tags: { surface: "gravel" } }, { m: 40 }), "rough");
  steers(fork({ m: 20, tags: { informal: "yes" } }, { m: 40 }), "rough");});

test("a road crossing is skipped where it is mapped and where a path only meets a road; one with signals counts half", () => {
  const long = { m: 90 };
  steers(fork({ m: 20, at: { osm: { highway: "crossing" } } }, long), "crossings");
  const bare = (highway: string): NavGraph => { const nav = fork({ m: 20 }, long); return { nodes: [...nav.nodes, node("R")], edges: [...nav.edges, walk("S", "R", 500, { way: 3 })], ways: { ...nav.ways, 3: { highway } } }; };
  assert.equal(via(bare("residential"), { crossings: toK(1) }), "A L B");
  assert.equal(via(bare("service"), { crossings: toK(1) }), "A S B"); // a driveway
  const lights = fork({ m: 20, at: { osm: { highway: "crossing", "crossing:signals": "yes" } } }, long);
  assert.equal(via(lights, { crossings: toK(1) }), "A S B"); // 120 m, under the 140 m saved
  assert.equal(via(lights, { crossings: Infinity }), "A L B");
});

test("climbing counts up slopes and stairs on foot, not down, nor by elevator", () => {
  const hill = (n: NavNode) => (n.id === "S" ? 4 : 0), nav = fork({ m: 20 }, { m: 40 });
  steers(nav, "climb", hill);
  assert.equal(via(nav, { climb: toK(1) }, (n) => -hill(n)), "A L B"); // down into a dip, then up
  assert.equal(via(nav, { climb: toK(1) }, (n) => ({ A: 8, S: 4, B: 0, L: 4 })[n.id]!), "A S B");
  const lift = (id: string) => node(id, { floorId: `X/${id}`, kind: "elevator" }), hall = (id: string) => node(id, { floorId: `X/${id}`, kind: "corridor" });
  const house: NavGraph = { nodes: [hall("A"), hall("B"), lift("E"), lift("F")],
    edges: [walk("A", "B", 1, { kind: "stair", accessible: false, rise: 8 }), walk("A", "E", 20), walk("E", "F", 0, { kind: "elevator", rise: 8 }), walk("F", "B", 20)] };
  assert.equal(via(house, {}), "A B");
  assert.equal(via(house, { climb: toK(1) }), "A E F B");
  assert.equal(via(house, { climb: toK(1) }, undefined, "B", "A"), "B A"); // down the stairs
});

test("elevators are left for the stairs, and ridden when nothing else goes there", () => {
  const at = (id: string, kind: NavNode["kind"] = "corridor") => node(id, { floorId: `X/${id}`, kind });
  const nav: NavGraph = { nodes: [at("A"), at("B"), at("E", "elevator"), at("F", "elevator")],
    edges: [walk("A", "E", 1), walk("E", "F", 0, { kind: "elevator", rise: 20 }), walk("F", "B", 1), walk("A", "B", 1, { kind: "stair", accessible: false, rise: 20 })] };
  assert.equal(via(nav, {}), "A E F B");
  assert.equal(via(nav, { elevators: Infinity }), "A B");
  assert.equal(via(nav, { elevators: Infinity, stairs: Infinity }), "A E F B");
});

test("going in and out, and doors not known to be public: gone round, or not minded", () => {
  const door = (id: string, more: Partial<NavNode> = {}) => node(id, { floorId: id.slice(0, 5), kind: "exit", ...more }), hall = node("X/F01/h", { floorId: "X/F01", kind: "corridor" });
  /** Through building X in 40 m, by a public door in, or round it in 160 m. */
  const cut: NavGraph = { nodes: [node("A"), node("B"), node("L"), hall, door("X/F01/i", { public: true }), door("X/F01/o", { public: true })],
    edges: [walk("A", "X/F01/i", 10), walk("X/F01/i", hall.id, 10), walk(hall.id, "X/F01/o", 10), walk("X/F01/o", "B", 10), walk("A", "L", 80), walk("L", "B", 80)] };
  const through = "A X/F01/i X/F01/h X/F01/o B";
  assert.equal(via(cut, {}), through);
  assert.equal(via(cut, { inout: toK(1) }), "A L B");
  /** Into X by the near door, or by a public one 200 m farther. */
  const into: NavGraph = { nodes: [node("A"), hall, door("X/F01/u"), door("X/F01/p", { public: true })],
    edges: [walk("A", "X/F01/u", 10), walk("X/F01/u", hall.id, 10), walk("A", "X/F01/p", 110), walk("X/F01/p", hall.id, 110)] };
  const to = (k: number, nav = into) => via(nav, { unproven: k }, undefined, "A", hall.id);
  assert.equal(to(0), "A X/F01/u X/F01/h"); // 150 m saves less
  assert.equal(to(toK(1)), "A X/F01/p X/F01/h");
  const nearer = { ...into, edges: into.edges.map((e) => (e.meters === 110 ? { ...e, meters: 50 } : e)) }; // 80 m farther
  assert.deepEqual([to(0, nearer), to(toK(-1), nearer)], ["A X/F01/p X/F01/h", "A X/F01/u X/F01/h"]);
});

test("a building picked is gone round, and gone through when there is no other way", () => {
  const nav: NavGraph = { nodes: [node("A"), node("B"), node("L"), node("X/F01/h", { floorId: "X/F01", kind: "corridor" })],
    edges: [walk("A", "X/F01/h", 10), walk("X/F01/h", "B", 10), walk("A", "L", 300), walk("L", "B", 300)] };
  const go = (n: NavGraph, ids: string[]) => { const r = navigator(n)({ id: "A", floorId: "", x: 0, z: 0 }, { id: "B", floorId: "", x: 0, z: 0 }, BEST, undefined, undefined, undefined, aroundEdges(n, ids))!; return [r.nodes[1].id, !!r.stuck]; };
  assert.deepEqual(go(nav, []), ["X/F01/h", false]);
  assert.deepEqual(go(nav, ["Y"]), ["X/F01/h", false]);
  assert.deepEqual(go(nav, ["X"]), ["L", false]);
  assert.deepEqual(go({ ...nav, edges: nav.edges.slice(0, 2) }, ["X"]), ["X/F01/h", true]);
  // not by a card door, nor by an emergency exit: rather through it
  assert.deepEqual(go({ ...nav, edges: nav.edges.map((e) => (e.from === "L" ? { ...e, locked: true } : e)) }, ["X"]), ["X/F01/h", true]);
  const alarm: NavGraph = { nodes: [node("A", { id: "Y/F01/a", floorId: "Y/F01", kind: "corridor" }), node("B"), node("X/F01/h", { floorId: "X/F01", kind: "corridor" }), node("Y/F01/e", { floorId: "Y/F01", kind: "exit", out: "emergency" })],
    edges: [walk("Y/F01/a", "X/F01/h", 10, { kind: "building_link" }), walk("X/F01/h", "B", 10), walk("Y/F01/a", "Y/F01/e", 100), walk("Y/F01/e", "B", 100)] };
  const r = navigator(alarm)({ id: "Y/F01/a", floorId: "", x: 0, z: 0 }, { id: "B", floorId: "", x: 0, z: 0 }, BEST, undefined, undefined, undefined, aroundEdges(alarm, ["X"]))!;
  assert.deepEqual([r.emergency.length, r.stuck], [0, true]);
});

test("a slider with an opposite starts in the middle, any other at the left; it stays where it is put, and between them they move every preference", () => {
  const all = Object.values(KNOBS).flat(), moved = new Set<string>();
  for (const { id, ends, min, at, put, say } of all) {
    assert.equal(at(BEST), 0, id);
    assert.equal(min, ends.length === 3 ? -SLIDER_MAX : 0, id);
    for (let i = Math.round(min * 20); i <= 21; i++) {
      const p = put(BEST, i / 20);
      assert.ok(Math.abs(at(p) - i / 20) < 1e-9, `${id} at ${i / 20}`);
      assert.doesNotMatch(say(p), /^$|NaN|Infinity|undefined|-\d/);
      for (const k of PREFS) if (p[k] !== BEST[k]) moved.add(k);
    }
  }
  assert.deepEqual([...moved].sort(), [...PREFS].sort());
  assert.deepEqual(tuned(KNOBS.ground, BEST), []);
  assert.deepEqual(tuned(KNOBS.ground, { ...BEST, roads: 1, rough: Infinity }), ["Walking on roads", "Unpaved or rough paths"]);
});

test("the last step to the left counts as the one before it: no price goes under the landmarks'", () => {
  const nav = fork({ m: 20, tags: { highway: "service" } }, { m: 40 }), end = (id: string) => ({ id, floorId: "", x: 0, z: 0 });
  const cost = (v: number) => navigator(nav)(end("A"), end("B"), { ...BEST, outdoor: toK(v), roads: toK(v) })!.cost;
  assert.ok(Math.abs(cost(-SLIDER_MAX) - cost(-1)) < 1e-6 && cost(-1) < cost(-0.95));
});

test("stairs or elevators: to the left no elevators, to the right no stairs, never both", () => {
  const { at, put } = KNOBS.main.find((k) => k.id === "stairs")!;
  assert.deepEqual(put({ ...BEST, stairs: 3 }, -1.05), { ...BEST, elevators: Infinity });
  assert.deepEqual(put({ ...BEST, elevators: 3 }, 1.05), { ...BEST, stairs: Infinity });
  assert.deepEqual(put({ ...BEST, elevators: 3 }, 0), BEST);
  assert.deepEqual(["nolift", "stepfree"].map((id) => at(PRESETS.find((p) => p.id === id)!.prefs)), [-1.05, 1.05]);
});

test("what the options did, against Best", () => {
  const best = { meters: 800, seconds: 0, outside: 300, stairs: 2 }, say = (w: Partial<typeof best>, same = false) => against({ ...best, ...w }, best, same, "normal");
  assert.equal(say({}, true), "Same way as Best");
  assert.equal(say({ meters: 960, outside: 100 }), "2 min longer than Best, 200 m less outside");
  assert.equal(say({ meters: 720, stairs: 3 }), "1 min shorter than Best, 1 floor more by stairs");
  assert.equal(say({ meters: 810, outside: 310 }), "Same time as Best, another way");
});

const DIR = new URL("../../../../data/graph/", import.meta.url);
test("on the real campus each tune changes some route and loses none", { skip: !existsSync(new URL("campus.json", DIR)) && "no nav graph here" }, () => {
  const read = (f: string): NavGraph => JSON.parse(readFileSync(new URL(f, DIR), "utf8"));
  const nav = merge(readdirSync(DIR).filter((f) => f.endsWith(".json") && f !== "inputs.json").map(read));
  // a made-up hill: the slopes themselves are the terrain's
  const find = navigator(nav, undefined, (n) => 20 * Math.sin(n.point[0] / 90)), rooms = nav.nodes.filter((n) => n.kind === "space" && n.spaceId), pairs: [NavNode, NavNode][] = [];
  for (let i = 0, seed = 7; i < 40; i++) { const pick = () => rooms[(seed = (seed * 48271) % 2147483647) % rooms.length]; pairs.push([pick(), pick()]); }
  const place = (n: NavNode) => ({ id: n.id, floorId: n.floorId, x: n.point[0], z: n.point[1] });
  const ways = (p: Prefs) => pairs.map(([a, b]) => find(place(a), place(b), p)), best = ways(BEST);
  const said = (r: (typeof best)[number]) => r?.nodes.map((n) => n.id).join();
  const ends: [keyof Prefs, number][] = [...TUNES.map((key): [keyof Prefs, number] => [key, Infinity]), ["unproven", toK(-SLIDER_MAX)], ["roads", toK(-SLIDER_MAX)]];
  for (const [key, k] of ends) {
    const never = ways({ ...BEST, [key]: k });
    assert.deepEqual(never.map((r) => !!r), best.map((r) => !!r), key);
    assert.ok(never.some((r, i) => said(r) !== said(best[i])), `${key} changes nothing`);
    never.forEach((r, i) => assert.ok(!r || r.locked.length <= best[i]!.locked.length, `${key}: a card door more`));
  }
  for (const { id, prefs } of PRESETS) if (prefs.stairs < Infinity) assert.deepEqual(ways(prefs).map((r) => !!r), best.map((r) => !!r), id);
});
