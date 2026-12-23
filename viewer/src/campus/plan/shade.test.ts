import assert from "node:assert/strict";
import { test } from "node:test";
import type { Point } from "../../../../schema/floorplan";
import { quantize } from "../../geometry.ts";
import { shade, sided } from "./shade.ts";

test("the shade lies in the wall's own space, whichever way its wall was drawn", () => {
  const ring: Point[] = [[0, 0], [10, 0], [10, 8], [0, 8]];
  for (const run of [[...ring, ring[0]], [ring[0], ...[...ring].reverse()]]) {
    const { q, o, s } = quantize(sided(run, ring, 1).flatMap(([a, b]) => [...a, ...b, 0, 1.2]), [0, 2, 0, 2, 1, 1]);
    const { position: p } = shade({ o, s }, q).geometry.attributes;
    const xs = Array.from({ length: p.count }, (_, i) => p.getX(i)), zs = Array.from({ length: p.count }, (_, i) => p.getZ(i));
    assert.equal(p.count, 16);
    assert.ok(Math.min(...xs) > -0.01 && Math.max(...xs) < 10.01 && Math.min(...zs) > -0.01 && Math.max(...zs) < 8.01);
    assert.ok(xs.some((x) => Math.abs(x - 0.7) < 0.01) && zs.some((z) => Math.abs(z - 7.3) < 0.01));
  }
});
