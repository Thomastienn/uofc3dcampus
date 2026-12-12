import assert from "node:assert/strict";
import { test } from "node:test";
import { goalPosition, projection } from "./minimap.ts";

test("nearby goals stay put and a distant pin keeps its bearing clear of north", () => {
  assert.deepEqual(goalPosition(0, 0, 64, 52), { x: 0, z: 0, outside: false });
  assert.deepEqual(goalPosition(-30, 20, 64, 52), { x: -30, z: 20, outside: false });
  for (const [w, h] of [[64, 52], [95, 75]]) {
    for (let i = 0; i < 360; i++) {
      const x = Math.sin(i) * 300, z = Math.cos(i) * 300;
      const p = goalPosition(x, z, w, h);
      assert.ok(p.outside && Math.abs(p.x) <= w - 8 && Math.abs(p.z) <= h - 8);
      assert.ok(Math.hypot(p.x, p.z + h - 13) >= 16);
      assert.ok(Math.abs(p.x * z - p.z * x) < 1e-8 && p.x * x + p.z * z > 0);
    }
  }
});

test("map picking reverses drawing at both sizes, with north up and no stretching", () => {
  const extent = { x: -200, z: -25, width: 1800, depth: 1750 };
  for (const [width, height] of [[128, 104], [190, 150], [280, 280], [650, 650]]) {
    const map = projection(width, height, 83, -67, 160, extent);
    const center = map.pick(0.5, 0.5);
    assert.deepEqual(center, width < 260 ? { x: 83, z: -67 } : { x: -200, z: -25 });
    const px = map.pixel(center.x + 8, center.z - 8);
    assert.ok(px.z < height / 2 && Math.abs(px.x - width / 2 + px.z - height / 2) < 1e-8);
    const point = map.pick(px.x / width, px.z / height);
    assert.ok(Math.hypot(point.x - center.x - 8, point.z - center.z + 8) < 1e-8);
    if (map.expanded) assert.ok(map.pixel(-1100, -900).x > 0 && map.pixel(700, 850).z < height);
  }
});
