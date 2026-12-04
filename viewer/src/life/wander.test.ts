import assert from "node:assert/strict";
import { test } from "node:test";
import { wander, type Gait, type Lawn } from "./wander.ts";

const lawn: Lawn = [100, -50, 15];
const gait: Gait = { speed: 3, reach: 6, rest: 8, hop: 0.2, hops: 4 };

test("wander stays on its lawn, moves no faster than its speed and repeats for the same seed and time", () => {
  for (let seed = 0; seed < 20; seed++) {
    let prev = wander(lawn, gait, seed, 0);
    for (let t = 0.05; t < 300; t += 0.05) {
      const p = wander(lawn, gait, seed, t);
      assert.ok(Math.hypot(p.x - lawn[0], p.z - lawn[1]) <= lawn[2] + 1e-9, `seed ${seed} off the lawn at t ${t}`);
      assert.ok(Math.hypot(p.x - prev.x, p.z - prev.z) <= gait.speed * 0.05 + 1e-6, `seed ${seed} jumps at t ${t}`);
      assert.ok(p.lift >= 0 && p.lift <= gait.hop);
      prev = p;
    }
    assert.deepEqual(wander(lawn, gait, seed, 42), wander(lawn, gait, seed, 42));
  }
});

test("wander stops a while between moves", () => {
  const still = Array.from({ length: 600 }, (_, i) => wander(lawn, gait, 3, i * 0.5).still >= 0).filter(Boolean).length;
  assert.ok(still > 300 && still < 600, `${still} of 600 samples standing`);
});
