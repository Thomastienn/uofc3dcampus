import assert from "node:assert/strict";
import { test } from "node:test";
import { feet } from "./feet.ts";

// a wall x 0..4 at z 0, from y `foot` to 3, as two triangles
const wall = (foot: number, z = 0) => ({ pos: [0, foot, z, 4, foot, z, 4, 3, z, 0, 3, z], tris: [0, 1, 2, 0, 2, 3] });
const flat = (y: number) => () => y;

test("a wall that ends at the ground floor gets one strip down into the lawn", () => {
  const { strips, depth } = feet([wall(0)], [10, 5, 0], flat(5));
  assert.deepEqual(strips, [0, 0, 0, 4, 0, 0]); // the foot alone, not the diagonal or the top
  assert.ok(depth[0] < -0.3, "under the bare land");
});

test("no strip under a wall in the ground, a wall carried by a lower one, or an overhang", () => {
  assert.equal(feet([wall(-0.5)], [0, 0, 0], flat(0)).depth.length, 0);
  assert.deepEqual(feet([wall(0), wall(-1, 0.1)], [0, 0, 0], flat(0)).depth, []);
  assert.equal(feet([wall(2)], [0, 0, 0], flat(0)).depth.length, 0);
});
