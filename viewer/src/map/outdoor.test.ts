import assert from "node:assert/strict";
import { test } from "node:test";
import { Batch } from "../geometry.ts";
import { bands, fence, treads } from "./outdoor.ts";
import { terrain } from "./terrain.ts";

const area = (p: [number, number][]) => Math.abs(p.reduce((s, [x, z], i) => s + x * p[(i + 1) % p.length][1] - p[(i + 1) % p.length][0] * z, 0)) / 2;

test("bands cover half of a plaza, straight or wavy, on both sides of the origin", () => {
  const square: [number, number][][] = [[[-12, -12], [12, -12], [12, 12]], [[-12, -12], [12, 12], [-12, 12]]];
  for (const amp of [0, 1]) {
    const out = bands(square, amp);
    const share = out.reduce((s, p) => s + area(p), 0) / (24 * 24);
    assert.ok(share > 0.45 && share < 0.55, `${amp}: ${share}`);
    assert.ok(out.flat().every(([x, z]) => Math.abs(x) <= 12 + 1e-9 && Math.abs(z) <= 12 + 1e-9));
  }
});

test("treads step evenly along a stair, carrying on round a corner", () => {
  const t = treads([[0, 0], [1.5, 0], [1.5, 1.5]], 2);
  assert.equal(t.length, 5); // 3 m of stair at 0.6 m
  assert.ok(t[0].every(([x, z]) => x > 0 && x < 0.6 && Math.abs(Math.abs(z) - 1) < 1e-9));
});

test("a fence stands on the ground and leaves a gate where a way crosses it", () => {
  const build = (ways: [[number, number], [number, number], number][]) => {
    const b = new Batch({ mpp: 1, origin: [0, 0] });
    fence(b, [[0, 0], [20, 0]], 1.5, 0x808080, terrain(), ways);
    return b.fillPos;
  };
  const whole = build([]), gated = build([[[10, -5], [10, 5], 2]]);
  assert.ok(gated.length > 0 && gated.length < whole.length);
  assert.ok(gated.every((v, i) => i % 3 !== 0 || v <= 8 || v >= 12));
  const ys = whole.filter((_, i) => i % 3 === 1);
  assert.deepEqual([Math.min(...ys), Math.max(...ys)].map((v) => Math.round(v * 100) / 100), [-0.8, 0.7]);
});
