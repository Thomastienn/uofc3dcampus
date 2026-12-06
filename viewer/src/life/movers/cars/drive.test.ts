import assert from "node:assert/strict";
import { test } from "node:test";
import { drive, light, type Car } from "./drive.ts";
import { roadGraph, stopLines } from "./graph.ts";

const car = (e: number, s: number, rank = 0): Car => ({ e, n: -1, p: -1, s, v: 12, lane: 0, rank, wait: 0, ghost: 0, still: 0, x: 0, z: 0, dx: 0, dz: 1, pace: 1, pull: 1, dest: -1, blink: 0, brake: 0 });

test("the two streets of a junction take turns", () => {
  assert.equal(light(0, 0, true), 0);
  assert.equal(light(0, 0, false), 2);
  assert.equal(light(25, 0, true), 1);
  assert.equal(light(31, 0, false), 0);
  assert.equal(light(31, 0, true), 2);
});

test("cars stop for red behind the line, queue without touching, and go on green", () => {
  const g = roadGraph([{ hw: "tertiary", w: 12, pts: [-1100, 0, 0, 0, 1100, 0] }, { hw: "tertiary", w: 12, pts: [0, -1100, 0, 0, 0, 1100] }]);
  const js = [[0, 0, 0, 12]];
  stopLines(g, js);
  // eastbound into the junction; east-west is red from t = 0 to 30
  const e = g.edges.findIndex((e) => e.p.pts[0] === -1100), len = g.edges[e].p.len;
  const a = car(e, len - 150), b = car(e, len - 175, 0.5), cars = [a, b];
  g.edges[e].next = [g.edges.findIndex((x) => x.p.pts[0] === 0 && x.p.pts.at(-2) === 1100)];
  (a.n = b.n = g.edges[e].next[0]);
  for (let t = 0; t < 29; t += 0.05) {
    drive(g, cars, js, t, 0.05, 1);
    assert.ok(a.x < -12 && b.x < a.x - 6.5, `t ${t.toFixed(2)}: a ${a.x.toFixed(1)}, b ${b.x.toFixed(1)}`);
  }
  assert.ok(a.v < 0.1 && b.v < 0.1 && a.x > -16);
  for (let t = 29; t < 45; t += 0.05) drive(g, cars, js, t, 0.05, 1);
  assert.ok(a.x > 20 && b.x > 0);
});

test("a car turning in stops behind one waiting just round the corner", () => {
  const g = roadGraph([{ hw: "tertiary", w: 12, pts: [-1100, 0, 0, 0, 1100, 0] }, { hw: "tertiary", w: 12, pts: [0, 1100, 0, 0] }]);
  const js = [[12, 0, 0, 9]]; // its stop line 2 m east of the corner, red east-west until t 30
  stopLines(g, js);
  const east = g.edges.findIndex((e) => e.p.pts[0] === 0 && e.p.pts.at(-2) === 1100), up = g.edges.findIndex((e) => e.p.pts[1] === 1100);
  const a = { ...car(east, 1), v: 0 }, b = { ...car(up, g.edges[up].p.len - 30, 1), n: east }, cars = [a, b];
  for (let t = 0; t < 25; t += 0.05) {
    drive(g, cars, js, t, 0.05, 1);
    assert.ok(Math.hypot(a.x - b.x, a.z - b.z) > 4, `t ${t.toFixed(2)}: a ${a.x.toFixed(1)},${a.z.toFixed(1)} b ${b.x.toFixed(1)},${b.z.toFixed(1)}`);
  }
  assert.ok(b.v < 0.1);
});

test("drivers keep their own pace: faster ones cruise faster, and no one holds one speed", () => {
  const g = roadGraph([{ hw: "tertiary", w: 12, pts: [-5000, 0, 5000, 0] }]);
  const e = g.edges.findIndex((e) => e.p.pts[0] === -5000), slow = { ...car(e, 0), pace: 0.85, pull: 0.7 }, fast = { ...car(e, 0), pace: 1.15, pull: 1.3 };
  const vs: number[] = [];
  for (let t = 0; t < 60; t += 0.05) (drive(g, [slow], [], t, 0.05, 1), drive(g, [fast], [], t, 0.05, 1), vs.push(slow.v));
  assert.ok(fast.v > slow.v + 2, `${slow.v} ${fast.v}`);
  assert.ok(Math.max(...vs.slice(-400)) - Math.min(...vs.slice(-400)) > 0.3);
});

test("a car turns and shifts lanes round a corner smoothly, no jump in place or heading", () => {
  // a two-lane oneway east, turning right (south) onto a two-way street; it drives the left lane, so its lane shifts in the turn too
  const g = roadGraph([{ hw: "tertiary", w: 12, oneway: 1, pts: [-1100, 0, 0, 0] }, { hw: "tertiary", w: 12, pts: [0, 0, 0, 1100] }]);
  const e = g.edges.findIndex((e) => e.p.pts[0] === -1100), s = g.edges.findIndex((e) => e.p.pts[1] === 0 && e.p.pts.at(-1) === 1100);
  const c = { ...car(e, g.edges[e].p.len - 40), n: s, lane: 1, v: 5 };
  let x = NaN, z = NaN, h = NaN;
  for (let t = 0; t < 16; t += 0.02) {
    drive(g, [c], [], t, 0.02, 1);
    const y = Math.atan2(c.dz, c.dx);
    if (!isNaN(x)) assert.ok(Math.hypot(c.x - x, c.z - z) < 0.3 && Math.abs(y - h) < 0.02, `t ${t.toFixed(2)}: ${c.x.toFixed(2)},${c.z.toFixed(2)} ${y}`);
    (x = c.x), (z = c.z), (h = y);
  }
  assert.ok(c.e === s && c.z > 20 && Math.abs(c.dz - 1) < 1e-6);
});
