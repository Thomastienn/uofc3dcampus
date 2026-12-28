import assert from "node:assert/strict";
import { test } from "node:test";
import type { RouteNode } from "./climb.ts";
import { onSlopes } from "./slopes.ts";

const node = (floorId: string, x: number, o?: Partial<RouteNode>): RouteNode => ({ id: `${floorId}/${x}`, kind: "corridor", floorId, point: [x, 0], ...o });
// floor A lies at 0 and rises 2 m from x = 10 to 30, where B goes on level at 2
const slope = (id: string, x: number) => (id === "A" ? Math.max(0, Math.min(2, (x - 10) / 10)) : 0);
const drawn = (path: RouteNode[]) => onSlopes(path, slope).map((n) => [n.point[0], (n.floorId === "B" ? 2 : 0) + slope(n.floorId, n.point[0])]);

test("a route line keeps to a sloping floor between two far nodes, and to the level floors before and after it", () => {
  const line = drawn([node("A", 0), node("B", 40)]);
  for (let x = 0; x <= 40; x += 0.5) {
    const i = Math.max(1, line.findIndex(([u]) => u >= x)), [[u, y], [v, w]] = [line[i - 1], line[i]];
    const at = y + (w - y) * (x - u) / (v - u), floor = Math.max(0, Math.min(2, (x - 10) / 10));
    assert.ok(Math.abs(at - floor) < 0.11, `${at} at ${x}, the floor is at ${floor}`);
  }
});

test("no points are added on level floors, nor on a ride up through a slope", () => {
  assert.equal(drawn([node("B", 0), node("B", 40)]).length, 2);
  assert.equal(drawn([node("A", 20, { kind: "elevator" }), node("B", 25, { kind: "elevator" })]).length, 2);
});
