import assert from "node:assert/strict";
import { test } from "node:test";
import { drive, LEN, type Car } from "./drive.ts";
import { light } from "./junction.ts";
import { driver, MAX_DEC, type Driver } from "./driver.ts";
import { roadGraph, stopLines } from "./graph.ts";

const car = (e: number, s: number, rank = 0): Car => ({ e, n: -1, p: -1, s, v: 12, lane: 0, rank, wait: 0, ghost: 0, still: 0, x: 0, z: 0, dx: 0, dz: 1, dest: -1, blink: 0, brake: 0, acc: 0, lag: 0, hold: 0, go: -1, halt: -1 });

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
  const e = g.edges.findIndex((e) => e.p.pts[0] === -5000), slow = { ...car(e, 0), d: { ...driver(0), v0: 0.9 } }, fast = { ...car(e, 0), d: { ...driver(0), v0: 1.12 } };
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

// a long straight road east, and the bumper gap (m) a follower settles at behind a leader cruising at a steady 7.2 m/s
const straight = () => roadGraph([{ hw: "tertiary", w: 12, pts: [-5000, 0, 5000, 0] }]);
function settle(d: Driver) {
  const g = straight(), e = g.edges.findIndex((e) => e.p.pts[0] === -5000);
  const lead = { ...car(e, 60), v: 7.2, d: { ...driver(0), v0: 0.6, drift: 0 } }, back = { ...car(e, 0, 0.5), v: 7.2, d };
  for (let t = 0; t < 120; t += 0.05) drive(g, [lead, back], [], t, 0.05, 1);
  return { gap: lead.s - back.s - LEN, v: back.v };
}

test("a follower settles at its driver's gap, s0 + v T (IDM's, a touch over for the speed it would like)", () => {
  const d = { ...driver(0), T: 1.5, s0: 2, v0: 1.5 }, { gap, v } = settle(d);
  assert.ok(Math.abs(v - 7.2) < 0.2, `v ${v}`);
  assert.ok(Math.abs(gap - (d.s0 + v * d.T)) < 1, `gap ${gap} vs ${d.s0 + v * d.T}`);
});

test("calm drivers keep longer gaps than bold ones", () => {
  const ds = Array.from({ length: 60 }, (_, i) => driver(i / 60)).sort((a, b) => a.T - b.T);
  const bold = settle({ ...ds[0], v0: 1.5 }).gap, calm = settle({ ...ds.at(-1)!, v0: 1.5 }).gap;
  assert.ok(calm > bold + 4, `calm ${calm} bold ${bold}`);
});

// eastbound into a signal at x 0, red east-west from t 0 to 30
function junction() {
  const g = roadGraph([{ hw: "tertiary", w: 12, pts: [-1100, 0, 0, 0, 1100, 0] }, { hw: "tertiary", w: 12, pts: [0, -1100, 0, 0, 0, 1100] }]);
  const js = [[0, 0, 0, 12]];
  stopLines(g, js);
  const e = g.edges.findIndex((e) => e.p.pts[0] === -1100), len = g.edges[e].p.len;
  const n = g.edges.findIndex((x) => x.p.pts[0] === 0 && x.p.pts.at(-2) === 1100);
  g.edges[e].next = [n];
  return { g, js, e, len, n };
}

test("braking for a car stood close ahead never passes the car's limit, nor drives backwards", () => {
  const { g, js, e, len, n } = junction();
  const a = { ...car(e, len - 40), v: 0, n }, b = { ...car(e, len - 75, 0.5), v: 16, n }, cars = [a, b];
  let worst = 0, v = b.v;
  for (let t = 0; t < 20; t += 0.05) {
    drive(g, cars, js, t, 0.05, 1);
    (worst = Math.max(worst, (v - b.v) / 0.05)), (v = b.v);
    assert.ok(b.v >= 0 && a.v >= 0 && a.s - b.s > LEN, `t ${t.toFixed(2)}: gap ${a.s - b.s}`);
  }
  assert.ok(worst > 5 && worst <= MAX_DEC + 1e-9, `${worst}`);
});

test("a queue at a green moves off one car after another, each its driver's reaction time after the one ahead", () => {
  const { g, js, e, len, n } = junction();
  const cars = [0, 1, 2, 3].map((k) => ({ ...car(e, len - 60 - 12 * k, k / 4), v: 0, n }));
  const start = cars.map(() => -1);
  for (let t = 0; t < 45; t += 0.05) {
    drive(g, cars, js, t, 0.05, 1);
    cars.forEach((c, k) => start[k] < 0 && t >= 30 && c.v > 0.3 && (start[k] = t));
  }
  assert.ok(start.every((s) => s > 0), `${start}`);
  assert.ok(start[0] >= 30 + cars[0].d!.react - 0.1, `${start[0]} ${cars[0].d!.react}`);
  for (let k = 1; k < 4; k++) assert.ok(start[k] - start[k - 1] >= cars[k].d!.react - 0.1, `${k}: ${start} ${cars[k].d!.react}`);
});

test("a car takes a 90 degree turn slower than a 30 degree bend", () => {
  // the turn from one road onto the next; the bend inside one road
  const turn = roadGraph([{ hw: "primary", w: 12, pts: [-1100, 0, 0, 0] }, { hw: "primary", w: 12, pts: [0, 0, 0, 1100] }]);
  const bend = roadGraph([{ hw: "primary", w: 12, pts: [-1100, 0, 0, 0, 1100 * Math.cos(Math.PI / 6), 1100 * Math.sin(Math.PI / 6)] }]);
  const slowest = (g: ReturnType<typeof roadGraph>) => {
    const e = g.edges.findIndex((e) => e.p.pts[0] === -1100), c = { ...car(e, 900), v: 16, n: g.edges[e].next[0] ?? -1, d: driver(0.3) };
    let min = Infinity;
    for (let t = 0; t < 30; t += 0.05) (drive(g, [c], [], t, 0.05, 1), Math.hypot(c.x, c.z) < 10 && (min = Math.min(min, c.v)));
    return min;
  };
  const v90 = slowest(turn), v30 = slowest(bend);
  assert.ok(v90 < v30 - 2 && v30 < 15, `90: ${v90} 30: ${v30}`);
});

test("brake lamps light braking and standing, held a moment, and go out cruising", () => {
  const { g, js, e, len, n } = junction(), c = { ...car(e, len - 200), n };
  let on = false, off = false;
  for (let t = 0; t < 25; t += 0.05) {
    const was = c.acc;
    drive(g, [c], js, t, 0.05, 1);
    if (c.acc < -0.6 || c.v < 0.3) (assert.equal(c.brake, 1), (on = true));
    if (c.acc > 0 && was > 0 && t > 1) (assert.equal(c.brake, 0), (off = true));
  }
  assert.ok(on && off && c.v < 0.3);
});
