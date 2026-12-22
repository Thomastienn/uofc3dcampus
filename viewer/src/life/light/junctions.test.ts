import assert from "node:assert/strict";
import { test } from "node:test";
import { CYCLE, farJunctions, junctions } from "./junctions.ts";

test("poles of one junction share a clock, other junctions get their own", () => {
  // two junctions 150 m apart, poles on their corners; one straddles x = 80 (a grid hash would split it)
  const a = [[60, 0], [95, 5], [62, 30], [96, 28], [78, 15]], b = [[230, 0], [255, 20], [232, 25]];
  const js = junctions([...a, ...b]);
  assert.equal(js.length, 2);
  assert.ok(Math.abs(js[0][0] - 78.2) < 0.01 && Math.abs(js[1][0] - 239) < 0.01);
  for (const [, , o] of js) assert.ok(o >= 0 && o < CYCLE);
  assert.ok(Math.abs(js[1][3] - Math.hypot(9, 15)) < 0.01); // b's farthest pole, [230, 0] from its centre [239, 15]
  assert.notEqual(js[0][2], js[1][2]);
});

test("no poles, no junctions", () => assert.deepEqual(junctions([]), []));

test("signals out where the map draws no poles are junctions too, those by drawn poles are not again", () => {
  const near = junctions([[0, 0], [20, 0]]);
  assert.deepEqual(farJunctions(near, [15, 5, 500, 0, 510, 10]).map((j) => j.slice(0, 2)), [[505, 5]]);
  assert.deepEqual(farJunctions(near), []);
});
