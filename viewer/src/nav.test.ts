import assert from "node:assert/strict";
import { test } from "node:test";
import type { NavGraph } from "../../schema/floorplan";
import { merge, navigator } from "./nav.ts";

const node = (id: string, floorId = "F1", x = 0, kind: "space" | "corridor" | "outdoor" = "space") => ({ id, floorId, point: [x, 0] as [number, number], kind });
const edge = (from: string, to: string, meters: number) => ({ from, to, kind: "walk" as const, meters, accessible: true });

const at = (id: string, floorId = "F1", x = 0) => ({ id, floorId, x, z: 0 });

test("navigator routes by space id, picks the cheaper way, null when cut off or nothing to snap to", () => {
  const nav: NavGraph = {
    nodes: [node("A"), node("B", "F1", 0, "corridor"), node("C"), node("D", "F2"), node("X"), node("E", "F1", 9, "corridor")],
    edges: [edge("A", "B", 1), edge("B", "D", 1), edge("A", "C", 5), edge("C", "D", 5), edge("B", "E", 3)],
  };
  const go = navigator(nav);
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
  assert.deepEqual(navigator(nav)(at("A"), at("", "outdoor", 45))!.nodes.map((n) => n.id), ["A", "O1", "O2"]);
});

test("merge joins graphs through link edges and drops links into graphs left out", () => {
  const a: NavGraph = { nodes: [node("A1"), node("A2")], edges: [edge("A1", "A2", 1)] };
  const b: NavGraph = { nodes: [node("B1")], edges: [] };
  const links: NavGraph = { nodes: [], edges: [edge("A2", "B1", 2), edge("A2", "C1", 1)] };
  assert.equal(navigator(merge([a, b, links]))(at("A1"), at("B1"))!.meters, 3);
  assert.equal(merge([a, links]).edges.length, 1);
});
