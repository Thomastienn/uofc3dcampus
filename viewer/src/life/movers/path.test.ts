import assert from "node:assert/strict";
import { test } from "node:test";
import { lane, nearestArc, path, sample, schedule, share, smooth } from "./path.ts";

const near = (a: number, b: number, e = 1e-6) => assert.ok(Math.abs(a - b) < e, `${a} != ${b}`);
// 30 m east, then 40 m north (z south)
const L = path([0, 0, 30, 0, 30, -40]);

test("arc length and sampling along a bent line", () => {
  near(L.len, 70);
  const o = sample(L, 45, [0, 0, 0, 0]);
  near(o[0], 30), near(o[1], -15), near(o[2], 0), near(o[3], -1);
  assert.deepEqual(sample(L, -5, [0, 0, 0, 0]), [0, 0, 1, 0]); // clamped
  near(sample(L, 99, [0, 0, 0, 0])[1], -40);
  const n = nearestArc(L, 33, -20);
  near(n.s, 50), near(n.d, 3);
});

test("lanes keep right of travel and come back the other side", () => {
  const o = [0, 0, 0, 0];
  lane(L, 10, 1.8, o); // heading east: right is south (+z)
  near(o[0], 10), near(o[1], 1.8), near(o[2], 1);
  lane(L, 45, 1.8, o); // heading north: right is east
  near(o[0], 31.8), near(o[1], -15);
  lane(L, 140 - 10, 1.8, o); // back west on the first leg: right is north
  near(o[0], 10), near(o[1], -1.8), near(o[2], -1);
  lane(L, 140 + 10, 1.8, o); // the loop repeats
  near(o[0], 10), near(o[1], 1.8);
});

test("a train runs in at speed, stops and dwells, and leaves", () => {
  const v = 15, a = 1, dwell = 30, { at, time } = schedule(2000, [1000], v, a, dwell);
  // 1000 m in: cruise then brake (v/a s, v²/2a m), dwell, then pull away and cruise out
  near(time, (1000 - 112.5) / v + 15 + dwell + 15 + (1000 - 112.5) / v);
  near(at(0), 0), near(at(10), 150);
  near(at((1000 - 112.5) / v + 15), 1000);
  near(at((1000 - 112.5) / v + 15 + dwell - 1), 1000);
  assert.equal(at(-1), -1), assert.equal(at(time + 1), -1);
  let last = 0;
  for (let t = 0; t < time; t += 0.25) {
    const s = at(t);
    assert.ok(s >= last && s - last <= v * 0.25 + 1e-9, `t ${t}: ${last} -> ${s}`); // never back, never past cruise speed
    last = s;
  }
  near(at(time - 1e-9), 2000, 1e-3);
});

test("a short hop between stops never reaches cruise speed", () => {
  const { at, time } = schedule(1000, [400, 500], 15, 1, 0);
  const mid = (400 - 112.5) / 15 + 15 + 10; // 100 m hop: 10 m/s at most (v² = a·D), half way 10 s in
  near(at(mid), 450);
  let max = 0;
  for (let t = 0.1; t < time; t += 0.1) max = Math.max(max, (at(t) - at(t - 0.1)) / 0.1);
  assert.ok(max <= 15 + 1e-6);
  assert.ok((at(mid + 0.05) - at(mid - 0.05)) / 0.1 <= 10 + 1e-6);
});

test("cars shared by weight, capped, summing to about n", () => {
  const c = share([1, 1, 2, 0], [100, 100, 3, 100], 40);
  assert.equal(c[3], 0), assert.equal(c[2], 3);
  assert.ok(Math.abs(c[0] - 10) <= 1 && Math.abs(c[1] - 10) <= 1);
  const many = share(Array(1000).fill(1), Array(1000).fill(9), 120);
  assert.ok(Math.abs(many.reduce((a, b) => a + b) - 120) <= 2);
});

test("smooth rounds a bend without a jump in place or heading, and across two lines", () => {
  const o = [0, 0, 0, 0];
  let px = 0, pz = 0, ph = 0;
  for (let s = 0; s <= 70; s += 0.25) {
    smooth(L, s, 8, null, null, o);
    const h = Math.atan2(o[3], o[2]);
    if (s > 0) assert.ok(Math.hypot(o[0] - px, o[1] - pz) < 0.26 && Math.abs(h - ph) < 0.06, `s ${s}`);
    (px = o[0]), (pz = o[1]), (ph = h);
  }
  near(smooth(L, 30, 8, null, null, o)[2], Math.SQRT1_2), near(o[0], 28), near(o[1], -2); // mid-bend: 45°, cut inside the corner
  near(smooth(L, 10, 8, null, null, o)[1], 0); // straight away from the bend
  // L's end turning onto a line going west: the same point from either side of the join
  const M = path([30, -40, 0, -40]), a = smooth(L, 70, 8, null, [-1, 0, 30], [0, 0, 0, 0]), b = smooth(M, 0, 8, [0, -1, 40], null, [0, 0, 0, 0]);
  a.forEach((x, i) => near(x, b[i]));
});
