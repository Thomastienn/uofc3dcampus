import assert from "node:assert/strict";
import { test } from "node:test";
import { projection } from "./minimap.ts";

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
