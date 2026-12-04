import assert from "node:assert/strict";
import { test } from "node:test";
import type { Point } from "../../../../schema/floorplan";
import { approaches, crosswalk, mast, onRoad, pedPoles, roadDetails, roadSign, stopBar, type Lane } from "./roads.ts";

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

test("stop bar covers the approach lanes only", () => {
  const bar = stopBar([-12, 0], 90, ew)!; // eastbound drives on the south (z > 0) half
  assert.ok(Math.min(...bar.map((p) => p[1])) > 0 && Math.max(...bar.map((p) => p[1])) <= 4.7 + 1e-9);
});

test("mast pole: far right corner past the cross road, facing the driver", () => {
  assert.deepEqual(mast([-10, 0], [1, 0], lanes), [5.2, 6.2, -1.57]); // 10 + 4 + 1.2 ahead, 5 + 1.2 right (south)
});

test("signs and ped poles stand off the road", () => {
  const s = roadSign([-10, 0], [1, 0], lanes)!;
  assert.deepEqual(s, [-10, 5.8, -1.57]);
  const nodeSign = roadSign([0, 0], [1, 0], lanes)!; // at the junction node: backs off the cross road
  assert.ok(!onRoad([nodeSign[0], nodeSign[1]], lanes) && nodeSign[0] < -4);
  const peds = pedPoles([-20, 0], null, ew);
  assert.equal(peds.length, 2);
  for (const [x, z] of peds) assert.ok(!onRoad([x, z], lanes));
  assert.ok(peds[0][1] * peds[1][1] < 0); // one each side
});

test("a ped pole by a cross road slides along the kerb off it", () => {
  const peds = pedPoles([0, 7], null, lanes); // a crosswalk on the north-south road just south of the east-west one
  assert.equal(peds.length, 2);
  for (const [x, z] of peds) assert.ok(!onRoad([x, z], lanes));
});

test("mast pole: a far corner all road falls back onto the divided cross road's median", () => {
  // one-way carriageways at x = -8 and 4 (6 m wide, median -5..1), a wide frontage road over the far right corner
  const divided: Lane[] = [[[-8, -50], [-8, 50], 3, true], [[4, 50], [4, -50], 3, true], [[18, -30], [18, 40], 11, false], ...ew];
  const [x, z] = mast([-20, 0], [1, 0], divided)!;
  assert.ok(x > -4.7 && x <= 0.7 && z > 5, `${x} ${z}`);
});

test("approaches: every way into a junction node, one way roads only inwards", () => {
  assert.equal(approaches([0, 0], lanes).length, 4);
  assert.deepEqual(approaches([0, 0], [[[-50, 0], [0, 0], 5, true], [[0, 0], [50, 0], 5, true]]), [[1, 0]]);
});

test("ped poles and masts stand at the mapped crosswalk's kerb ends, not in asphalt our ribbons miss", () => {
  // the real road is wider than its 10 m ribbon: the footway across it ends 8 m out each side
  const walk: Point[] = [[-20, -8], [-20, 0], [-20, 8]];
  const peds = pedPoles([-20, 0], null, ew, [walk]);
  assert.equal(peds.length, 2);
  for (const [, z] of peds) assert.ok(Math.abs(Math.abs(z) - 8) < 0.01, `${z}`);
  const { props } = roadDetails({ crossings: [{ at: [-20, 0], style: "lines", signals: true, dir: null }], signals: [{ at: [-30, 0], dir: 90 }],
    signs: [], walks: [walk] }, ew);
  assert.deepEqual(props.signal_mast.slice(0, 2), [-18.1, 8]); // snapped onto the far kerb end, beside the walk
});
