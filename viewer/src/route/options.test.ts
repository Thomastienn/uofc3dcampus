import assert from "node:assert/strict";
import { test } from "node:test";
import type { NavEdge, NavGraph } from "../../../schema/floorplan";
import { navigator, type Prefs } from "./nav.ts";
import { routeOptions, shared } from "./options.ts";
import { BEST } from "./prefs.ts";

const best: Prefs = { ...BEST, rooms: 0 };
const node = (id: string, x: number, z: number, floorId = "F1") =>
  ({ id, floorId, point: [x, z] as [number, number], kind: floorId === "outdoor" ? ("outdoor" as const) : ("corridor" as const) });
/** A -> B through each middle node, edges as long as they are on the map. */
function ways(mids: ReturnType<typeof node>[]): NavGraph {
  const a = node("A", 0, 0), b = node("B", 40, 0);
  const edge = (p: typeof a, q: typeof a): NavEdge => ({ from: p.id, to: q.id, kind: "walk", accessible: true, meters: Math.hypot(p.point[0] - q.point[0], p.point[1] - q.point[1]) });
  return { nodes: [a, b, ...mids], edges: mids.flatMap((m) => [edge(a, m), edge(m, b)]) };
}
const options = (nav: NavGraph, prefs = best) => {
  const go = navigator(nav), at = (id: string) => ({ id, floorId: "F1", x: 0, z: 0 });
  return routeOptions((p, detour) => go(at("A"), at("B"), p, undefined, detour), prefs).map((o) => [o.kind, o.nodes[1].id]);
};

test("offers the best way, then other ways not much longer; one far longer is left out", () => {
  assert.deepEqual(options(ways([node("M1", 20, 2), node("M2", 20, -8), node("M3", 20, 60)])), [["best", "M1"], ["other", "M2"]]);
});

test("offers a warmer way that walks much less outside, and caps the ways at three", () => {
  const nav = ways([node("O", 20, 1, "outdoor"), node("M1", 20, 6), node("M2", 20, -7), node("M3", 20, 9)]);
  assert.deepEqual(options(nav), [["best", "O"], ["warm", "M1"], ["other", "M2"]]);
});

test("shared: the share of a route's length on another's edges", () => {
  const n = [node("A", 0, 0), node("B", 10, 0), node("C", 20, 0), node("D", 10, 5)];
  const r = (...ids: string[]) => ({ meters: 0, outside: 0, stairs: 0, seconds: 0, locked: [], unsure: [], emergency: [], entries: [], closed: [], ground: [], areas: [], cost: 0, nodes: ids.map((id) => n.find((x) => x.id === id)!) });
  assert.equal(shared(r("A", "B", "C"), r("C", "B", "A")), 1);
  assert.equal(shared(r("A", "B", "C"), r("A", "B", "D")), 0.5);
  assert.equal(shared(r("A", "D"), r("A", "B")), 0);
});
