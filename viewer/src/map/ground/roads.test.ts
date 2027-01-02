import assert from "node:assert/strict";
import { test } from "node:test";
import type { Point } from "../../../../schema/floorplan";
import { approaches, crosswalk, onRoad, roadSign, seenWalk, stopBar, type Lane } from "./roads.ts";

// an east-west road 10 m wide crossed by a north-south road 8 m wide at the origin
const ew: Lane[] = [[[-50, 0], [0, 0], 5, false], [[0, 0], [50, 0], 5, false]];
const ns: Lane[] = [[[0, -50], [0, 0], 4, false], [[0, 0], [0, 50], 4, false]];
const lanes = [...ew, ...ns];
const zs = (qs: Point[][]) => qs.flat().map((p) => p[1]);

test("crosswalk lines: two 0.25 m side lines kerb to kerb, 0.3 m short of it", () => {
  const q = crosswalk([-20, 0], "lines", null, ew);
  assert.equal(q.length, 2);
  for (const l of q) assert.ok(Math.abs(Math.max(...l.map((p) => p[0])) - Math.min(...l.map((p) => p[0])) - 0.25) < 1e-9);
  assert.ok(Math.abs(Math.max(...zs(q)) - 4.7) < 1e-9 && Math.abs(Math.min(...zs(q)) + 4.7) < 1e-9);
});

test("ladder bars run along the road and a skewed walk still stops at the kerbs", () => {
  const q = crosswalk([-20, 0], "ladder", 30, ew);
  assert.equal(q.length, 2 + 9); // (9.4 + 0.6) / 1.1 bars
  for (const bar of q.slice(2)) assert.ok(Math.abs(bar[0][1] - bar[1][1]) < 1e-9); // a bar's long edge keeps z: parallel to traffic
  assert.ok(Math.max(...zs(q).map(Math.abs)) <= 4.7 + 1e-9);
  assert.deepEqual(crosswalk([-20, 30], "lines", null, ew), []); // not on a road
});

test("a crosswalk read off an aerial runs from end to end, its bars along the road", () => {
  const q = seenWalk(["zebra", 3, [-20, -6], [-20, 6]], ew);
  assert.ok(q.length === 11 && Math.max(...zs(q)) <= 6 && Math.max(...zs(q)) > 5.5);
  assert.ok(q.every((bar) => Math.abs(bar[0][1] - bar[1][1]) < 1e-9 && Math.abs(Math.abs(bar[0][0] - bar[1][0]) - 3) < 1e-9));
});

test("stop bar covers the approach lanes only", () => {
  const bar = stopBar([-12, 0], 90, ew)!; // eastbound drives on the south (z > 0) half
  assert.ok(Math.min(...bar.map((p) => p[1])) > 0 && Math.max(...bar.map((p) => p[1])) <= 4.7 + 1e-9);
});

test("signs stand off the road", () => {
  const s = roadSign([-10, 0], [1, 0], lanes)!;
  assert.deepEqual(s, [-10, 5.8, -1.57]);
  const nodeSign = roadSign([0, 0], [1, 0], lanes)!; // at the junction node: backs off the cross road
  assert.ok(!onRoad([nodeSign[0], nodeSign[1]], lanes) && nodeSign[0] < -4);
});

test("approaches: every way into a junction node, one way roads only inwards", () => {
  assert.equal(approaches([0, 0], lanes).length, 4);
  assert.deepEqual(approaches([0, 0], [[[-50, 0], [0, 0], 5, true], [[0, 0], [50, 0], 5, true]]), [[1, 0]]);
});
