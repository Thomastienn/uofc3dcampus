import assert from "node:assert/strict";
import { test } from "node:test";
import { lifts } from "./lifts.ts";

test("an elevator is one over its floors; two side by side are one unless they stop at other floors", () => {
  const node = (id: string, floorId: string, x: number) => ({ id, floorId, point: [x, 0], kind: "elevator" }), edge = (from: string, to: string) => ({ from, to, kind: "elevator" });
  const g = { nodes: [node("a1", "F1", 0), node("a2", "F2", 0.2), node("b1", "F1", 3), node("b2", "F2", 3), node("c2", "F2", 5), { ...node("s", "F1", 9), kind: "stair" }], edges: [edge("a1", "a2"), edge("b1", "b2")] };
  assert.deepEqual([...lifts(g as unknown as Parameters<typeof lifts>[0])], [["F1", [[0, 0, 0]]], ["F2", [[0, 0, 0], [5, 0, 1]]]]);
});

test("three elevators in a row are one, though the first and the last are 6.7 m apart", () => {
  const nodes = [44.7, 41.5, 38.5].flatMap((z, i) => ["F1", "F2"].map((floorId) => ({ id: `${i}${floorId}`, floorId, point: [i, z], kind: "elevator" })));
  const edges = [0, 1, 2].map((i) => ({ from: `${i}F1`, to: `${i}F2`, kind: "elevator" }));
  assert.deepEqual([...lifts({ nodes, edges } as unknown as Parameters<typeof lifts>[0])], [["F1", [[0, 44.7, 0]]], ["F2", [[0, 44.7, 0]]]]);
});
