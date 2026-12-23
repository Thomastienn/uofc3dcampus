import assert from "node:assert/strict";
import { test } from "node:test";
import type { Point } from "../../../../schema/floorplan";
import { rim } from "./shaft.ts";

const box = (x0: number, z0: number, x1: number, z1: number): Point[] => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
const length = (edges: number[][]) => edges.reduce((s, [ax, az, bx, bz]) => s + Math.hypot(bx - ax, bz - az), 0);

test("the rim of a stairwell goes round its pieces together, not between them, and points out whichever way they wind", () => {
  for (const second of [box(2, 0, 4, 3), box(2, 0, 4, 3).reverse()]) {
    const edges = rim([box(0, 0, 2, 3), second]);
    assert.ok(Math.abs(length(edges) - 14) < 0.05, String(length(edges)));
    for (const [ax, az, bx, bz, nx, nz] of edges) {
      const x = (ax + bx) / 2 + 0.1 * nx, z = (az + bz) / 2 + 0.1 * nz;
      assert.ok(x < 0 || x > 4 || z < 0 || z > 3);
    }
  }
});

test("no rail where one walks on to the stair", () => {
  const edges = rim([box(0, 0, 2, 3)], (_x, z) => z > 0.01);
  assert.ok(Math.abs(length(edges) - 8) < 0.05);
});
