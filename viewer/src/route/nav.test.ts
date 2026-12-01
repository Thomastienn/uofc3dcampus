import assert from "node:assert/strict";
import { test } from "node:test";
import type { NavEdge, NavGraph } from "../../../schema/floorplan";
import { merge, navigator, type Place } from "./nav.ts";

const node = (id: string, floorId = "F1", x = 0, kind: "space" | "corridor" | "outdoor" = "space") => ({ id, floorId, point: [x, 0] as [number, number], kind });
const edge = (from: string, to: string, meters: number, more: Partial<NavEdge> = {}): NavEdge => ({ from, to, kind: "walk", meters, accessible: true, ...more });

const at = (id: string, floorId = "F1", x = 0) => ({ id, floorId, x, z: 0 });

test("navigator routes by space id, picks the cheaper way, null when cut off or nothing to snap to", () => {
  const nav: NavGraph = {
    nodes: [node("A"), node("B", "F1", 0, "corridor"), node("C"), node("D", "F2"), node("X"), node("E", "F1", 9, "corridor")],
    edges: [edge("A", "B", 1), edge("B", "D", 1), edge("A", "C", 5), edge("C", "D", 5), edge("B", "E", 3)],
  };
  const nav0 = navigator(nav), go = (a: Place, b: Place) => nav0(a, b, "best");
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
  assert.deepEqual(navigator(nav)(at("A"), at("", "outdoor", 45), "best")!.nodes.map((n) => n.id), ["A", "O1", "O2"]);
});

test("merge joins graphs through link edges and drops links into graphs left out", () => {
  const a: NavGraph = { nodes: [node("A1"), node("A2")], edges: [edge("A1", "A2", 1)] };
  const b: NavGraph = { nodes: [node("B1")], edges: [] };
  const links: NavGraph = { nodes: [], edges: [edge("A2", "B1", 2), edge("A2", "C1", 1)] };
  assert.equal(navigator(merge([a, b, links]))(at("A1"), at("B1"), "best")!.meters, 3);
  assert.equal(merge([a, links]).edges.length, 1);
});

test("profiles price the same edges: rooms and storeys on best, no stairs on accessible; meters stay true lengths", () => {
  // S1 -> S2: stair (rise 4: 12) or elevator (rise 4: 20, but 6 m to reach); A -> B: through a room (2 m, costs 6) or along 5 m of corridor
  const nav: NavGraph = {
    nodes: [node("S1"), node("S2", "F2"), node("E1"), node("E2", "F2"), node("A"), node("B"), node("R")],
    edges: [edge("S1", "S2", 1, { kind: "stair", rise: 4, accessible: false }), edge("S1", "E1", 3), edge("E1", "E2", 0, { kind: "elevator", rise: 4 }),
      edge("E2", "S2", 3), edge("A", "R", 1, { room: true }), edge("R", "B", 1, { room: true }), edge("A", "B", 5)],
  };
  const go = navigator(nav);
  const stair = go(at("S1"), at("S2", "F2"), "best")!;
  assert.deepEqual([stair.nodes.map((n) => n.id), stair.cost, stair.meters], [["S1", "S2"], 12, 1]);
  const lift = go(at("S1"), at("S2", "F2"), "accessible")!;
  assert.deepEqual([lift.nodes.map((n) => n.id), lift.cost, lift.meters], [["S1", "E1", "E2", "S2"], 26, 6]);
  assert.deepEqual(go(at("A"), at("B"), "best")!.nodes.map((n) => n.id), ["A", "B"]); // corridor 5 < room 3 x 2
  assert.equal(go(at("A"), at("B"), "best")!.meters, 5);
});

test("indoor profile takes a longer way inside over a shorter one outdoors", () => {
  const nav: NavGraph = {
    nodes: [node("A"), node("B"), node("O1", "outdoor", 0, "outdoor"), node("O2", "outdoor", 0, "outdoor"), node("C", "F1", 0, "corridor")],
    edges: [edge("A", "O1", 1), edge("O1", "O2", 8), edge("O2", "B", 1), edge("A", "C", 10), edge("C", "B", 10)],
  };
  const go = navigator(nav);
  assert.deepEqual(go(at("A"), at("B"), "best")!.nodes.map((n) => n.id), ["A", "O1", "O2", "B"]);
  const r = go(at("A"), at("B"), "indoor")!;
  assert.deepEqual([r.nodes.map((n) => n.id), r.meters, r.cost], [["A", "C", "B"], 20, 20]); // outdoors would cost 30
});
