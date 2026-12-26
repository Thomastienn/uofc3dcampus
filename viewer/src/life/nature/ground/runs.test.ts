import assert from "node:assert/strict";
import { test } from "node:test";
import { joined, runs } from "./runs.ts";

const strip = (pts: number[], w = 2.5) => ({ w, c: 1, pts });

test("runs: ways of one path that meet end to end are one run, either way round; a side path is not", () => {
  const got = joined([strip([0, 0, 10, 0]), strip([20, 1, 10, 0]), strip([10, 0, 10, 30]), strip([0, 0, -10, 0], 5)]);
  assert.deepEqual(got.map((s) => s.pts), [[0, 0, 10, 0, 20, 1], [10, 0, 10, 30], [0, 0, -10, 0]]);
});

test("runs: a sharp bend cuts a path in two, a gentle one does not, and a piece's joints count on from the last", () => {
  assert.equal(runs(strip([0, 0, 20, 0, 20, 20])).length, 2);
  const [one, ...none] = runs(strip([0, 0, 20, 0, 40, 6]));
  assert.equal(none.length, 0);
  one.pieces.slice(1).forEach((p, i) => assert.ok(Math.abs(p.nums[10] - one.pieces[i].nums[11]) < 1e-9));
  assert.deepEqual([one.pieces[0].soft[0], one.pieces.at(-1)!.soft[1]], [false, false]);
});

test("runs: a line of no length has none", () => assert.deepEqual(runs(strip([3, 3, 3, 3])), []));
