import assert from "node:assert/strict";
import { test } from "node:test";
import type { NavGraph } from "../../../../schema/floorplan";
import { amenities } from "./key.ts";

test("amenities are the floor's stairs, elevators and washrooms and every exit that is a way in", () => {
  const node = (id: string, kind: string, floorId = "A/1", more = {}) => ({ id, kind, floorId, point: [0, 0], ...more });
  const graph = { nodes: [node("s", "stair"), node("s2", "stair", "A/2"), node("e", "elevator"), node("w", "space"), node("r", "space"), node("x", "exit", "A/0"), node("m", "exit", "A/1", { out: "emergency" })], edges: [] } as unknown as NavGraph;
  const found = amenities({ id: "A/1", rooms: [["1W", 0, 0, "w", 1], ["1", 0, 0, "r"]], areas: undefined }, graph);
  assert.deepEqual([...found].map(([n, kind]) => `${n.id} ${kind}`), ["s stair", "e elevator", "w washroom", "x exit"]);
});
