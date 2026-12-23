import assert from "node:assert/strict";
import { test } from "node:test";
import { inside } from "../../geometry.ts";
import { nearby, within } from "./nearby.ts";

test("finds every box a scan finds, in the same order, across cells and below zero", () => {
  let seed = 7;
  const r = (span: number) => ((seed = seed * 48271 % 2147483647) / 2147483647 - 0.5) * span;
  const boxes = Array.from({ length: 400 }, () => { const x = r(80), z = r(80); return [x, z, x + r(12), z + r(12)]; }), near = nearby(boxes.length, (i) => boxes[i]);
  for (let q = 0; q < 200; q++) {
    const x = r(90), z = r(90), u = q % 2 ? x : x + r(9), v = q % 2 ? z : z + r(9), pad = q % 3 / 2;
    const hits = boxes.flatMap(([ax, az, bx, bz], i) => Math.min(ax, bx) <= Math.max(x, u) + pad && Math.max(ax, bx) >= Math.min(x, u) - pad &&
      Math.min(az, bz) <= Math.max(z, v) + pad && Math.max(az, bz) >= Math.min(z, v) - pad ? [i] : []);
    const got = near(x, z, u, v, pad);
    assert.deepEqual(got.filter((i) => hits.includes(i)), hits);
    assert.ok(got.length < 200, "only what is close by");
  }
});

test("a point is within a ring exactly when a walk over all its edges says so", () => {
  const ring = Array.from({ length: 300 }, (_, i): [number, number] => { const r = 20 + 9 * Math.sin(i * 1.7); return [r * Math.cos(i * Math.PI / 150), Math.round(10 * r * Math.sin(i * Math.PI / 150)) / 10]; });
  const quick = within(ring);
  for (let x = -31; x < 31; x += 0.7) for (let z = -31; z < 31; z += 0.1) assert.equal(quick(x, z), inside([x, z], ring), `${x}, ${z}`);
});
