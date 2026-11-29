import assert from "node:assert/strict";
import { test } from "node:test";
import { heading, track } from "./walk.ts";

test("track interpolates by distance, clamps at the ends, reports the segment", () => {
  const t = track([[0, 0, 0], [10, 0, 0], [10, 4, 0], [10, 4, -6]]);
  assert.equal(t.length, 20);
  assert.deepEqual(t.at(5), { p: [5, 0, 0], i: 0 });
  assert.deepEqual(t.at(12), { p: [10, 2, 0], i: 1 });
  assert.deepEqual(t.at(17), { p: [10, 4, -3], i: 2 });
  assert.deepEqual(t.at(-1).p, [0, 0, 0]);
  assert.deepEqual(t.at(99).p, [10, 4, -6]);
  assert.deepEqual(track([[1, 2, 3]]).at(0), { p: [1, 2, 3], i: 0 });
});

test("heading faces along the route, null on a vertical stretch", () => {
  const t = track([[0, 0, 0], [0, 0, -10], [0, 8, -10], [10, 8, -10]]);
  assert.equal(heading(t, 5)! + 0, 0); // -z: three.js camera default (+ 0 turns -0 into 0)
  assert.equal(heading(t, 14), null); // mid-stair
  assert.ok(Math.abs(heading(t, 25)! + Math.PI / 2) < 1e-9); // +x
});
