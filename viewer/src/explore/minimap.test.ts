import assert from "node:assert/strict";
import { test } from "node:test";
import { framed, projection } from "./minimap.ts";

const extent = { x: -200, z: -25, width: 1800, depth: 1750 };

test("map picking reverses drawing at every size and zoom, with north up and no stretching", () => {
  for (const map of [projection(128, 104, 83, -67, 0.8), projection(190, 150, 83, -67, 1.2),
    framed(280, 280, extent, 1, { x: 83, z: -67 }), framed(650, 650, extent, 5, { x: 83, z: -67 })]) {
    const { width, height } = map, center = map.pick(0.5, 0.5);
    const px = map.pixel(center.x + 8, center.z - 8);
    assert.ok(px.z < height / 2 && Math.abs(px.x - width / 2 + px.z - height / 2) < 1e-8);
    const point = map.pick(px.x / width, px.z / height);
    assert.ok(Math.hypot(point.x - center.x - 8, point.z - center.z + 8) < 1e-8);
  }
});

test("the large map shows all of campus zoomed out, and closer in stops at its edge", () => {
  const all = framed(650, 650, extent, 1, { x: 700, z: 850 });
  assert.ok(all.pixel(-1100, -900).x > 0 && all.pixel(700, 850).z < 650);
  const close = framed(650, 650, extent, 5, { x: 83, z: -67 }).pick(0.5, 0.5);
  assert.ok(Math.hypot(close.x - 83, close.z + 67) < 1e-8);
  const corner = framed(650, 650, extent, 5, { x: 5000, z: 5000 }).pixel(700, 850);
  assert.ok(Math.abs(corner.x - 634) < 1e-6 && Math.abs(corner.z - 634) < 1e-6);
});
