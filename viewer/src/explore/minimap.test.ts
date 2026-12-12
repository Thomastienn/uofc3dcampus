import assert from "node:assert/strict";
import { test } from "node:test";
import { goalPosition } from "./minimap.ts";

test("nearby goals stay put and a distant pin keeps its bearing clear of north", () => {
  assert.deepEqual(goalPosition(0, 0, 50), { x: 0, z: 0, outside: false });
  assert.deepEqual(goalPosition(-30, 20, 50), { x: -30, z: 20, outside: false });
  for (const r of [50, 80]) {
    for (let i = 0; i < 360; i++) {
      const x = Math.sin(i) * 300, z = Math.cos(i) * 300;
      const p = goalPosition(x, z, r);
      assert.ok(p.outside && Math.hypot(p.x, p.z) <= r - 8);
      assert.ok(Math.hypot(p.x, p.z + r - 12) >= 16);
      assert.ok(Math.abs(p.x * z - p.z * x) < 1e-8 && p.x * x + p.z * z > 0);
    }
  }
});
