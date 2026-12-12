import assert from "node:assert/strict";
import { test } from "node:test";
import { floorBounds } from "./plan.ts";

test("expanded floor includes wall ends and labelled rooms, without scaling to the entire page", () => {
  const bounds = floorBounds({
    x: { mpp: 1, origin: [0, 0] }, region: [0, 0, 1000, 1000],
    walls: new Float32Array([-34, 10, -19, 10, -31, 20, -19, 30]),
    rooms: [["203", -24, 32, "room"]],
  });
  assert.deepEqual(bounds, { x: -26.5, z: 21, width: 15, depth: 22 });
});

test("rotated raster plan uses world coordinates for all corners", () => {
  const bounds = floorBounds({
    x: { mpp: 0.5, origin: [20, 50], rot: Math.PI / 2 }, region: [0, 0, 80, 40], rooms: [],
  });
  assert.ok(Math.abs(bounds.x - 10) < 1e-6 && bounds.z === 70);
  assert.ok(Math.abs(bounds.width - 20) < 1e-6 && bounds.depth === 40);
});
