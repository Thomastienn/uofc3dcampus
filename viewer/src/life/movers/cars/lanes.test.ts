import assert from "node:assert/strict";
import { test } from "node:test";
import { drive, LEN, newCar } from "./drive.ts";
import { driver } from "./driver.ts";
import { roadGraph } from "./graph.ts";

// two lanes one way east (lane 0 at the kerb)
const road = (more: Parameters<typeof roadGraph>[0] = []) => roadGraph([{ hw: "secondary", w: 8, oneway: 1, pts: [-2000, 0, 0, 0] }, { hw: "secondary", w: 8, oneway: 1, pts: [0, 0, 2000, 0] }, ...more]);

test("a driver behind a slow car signals, then goes past it in the other lane, touching no one", () => {
  const g = road(), e = g.edges.findIndex((e) => e.p.pts[0] === -2000), n = g.edges.findIndex((e) => e.p.pts.at(-2) === 2000);
  const slow = newCar({ e, n, s: 60, v: 5, d: { ...driver(0), v0: 0.35, drift: 0 } }), fast = newCar({ e, n, s: 20, v: 12, rank: 0.5, d: { ...driver(0.5), v0: 1.1 } });
  let signalled = -1, went = -1;
  for (let t = 0; t < 40; t += 0.05) {
    drive(g, [slow, fast], [], t, 0.05, 1);
    if (fast.lc === 1 && signalled < 0) (signalled = t), assert.equal(fast.blink, -1);
    if (fast.lane === 1 && went < 0) went = t;
    assert.ok(Math.abs(fast.x - slow.x) > LEN - 1 || Math.abs(fast.z - slow.z) > 1.9, `t ${t.toFixed(2)}`);
  }
  assert.ok(signalled >= 0 && went > signalled + 0.4, `${signalled} ${went}`);
  assert.ok(fast.x > slow.x + 20);
});

test("a driver gets over into the lane its turn is made from, before it gets there", () => {
  const g = road([{ hw: "secondary", w: 8, pts: [0, 0, 0, -900] }]);
  const e = g.edges.findIndex((e) => e.p.pts[0] === -2000), n = g.edges.findIndex((e) => e.p.pts.at(-1) === -900);
  const c = newCar({ e, n, s: g.edges[e].p.len - 180, v: 10, lane: 0 });
  for (let t = 0; t < 60 && c.e === e; t += 0.05) {
    drive(g, [c], [], t, 0.05, 1);
    if (g.edges[e].p.len - c.s < 15 && c.e === e) assert.equal(c.lane, 1);
  }
  assert.equal(c.e, n); // north, a left turn
});

test("a driver who has signalled to pass stops signalling when its turn from the lane it is in comes up", () => {
  const g = road([{ hw: "secondary", w: 8, pts: [0, 0, 0, 900] }]);
  const e = g.edges.findIndex((e) => e.p.pts[0] === -2000), n = g.edges.findIndex((e) => e.p.pts.at(-1) === 900);
  const c = newCar({ e, n, s: g.edges[e].p.len - 150, v: 10, lane: 0, lc: 1, mull: 5 });
  for (let t = 0; t < 1; t += 0.05) drive(g, [c], [], t, 0.05, 1);
  assert.ok(c.lc === -1 && c.lane === 0);
});
