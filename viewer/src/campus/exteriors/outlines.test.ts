import assert from "node:assert/strict";
import { test } from "node:test";
import { outline } from "./outlines.ts";

/** Two triangles over the ground rectangle x0..x1, z0..z1 at height y. */
const slab = (x0: number, z0: number, x1: number, z1: number, y: number) => [x0, y, z0, x1, y, z0, x1, y, z1, x0, y, z0, x1, y, z1, x0, y, z1];
const line = (pos: number[]) => outline(pos, pos.filter((_, i) => i % 3 === 0).map((_, i) => i));
const length = (l: number[]) => { let m = 0; for (let i = 0; i < l.length; i += 4) m += Math.hypot(l[i + 2] - l[i], l[i + 3] - l[i + 1]); return m; };

test("the line goes round what is seen from above: not over seams, a tower on the roof, nor twice for a floor under it", () => {
  const l = line([...slab(0, 0, 20, 10, 5), ...slab(20, 0, 30, 10, 5), ...slab(0, 0, 30, 10, 0), ...slab(5, 3, 12, 7, 20)]);
  assert.ok(Math.abs(length(l) - 80) < 6, `${length(l)} m`);
  for (let i = 0; i < l.length; i += 2) assert.ok(l[i] < 0.01 || l[i] > 29.99 || l[i + 1] < 0.01 || l[i + 1] > 9.99, `${l[i]}, ${l[i + 1]}`);
});

test("an edge that is partly inside is drawn where it is outside; walls alone have no line", () => {
  const l = line([...slab(0, 0, 20, 10, 5), ...slab(12, 10, 20, 20, 8)]); // an L
  for (let i = 0; i < l.length; i += 4) assert.ok(!(l[i + 1] === 10 && l[i + 3] === 10 && Math.max(l[i], l[i + 2]) > 13.5), "over the joint");
  assert.ok(Math.abs(length(l) - 80) < 6, `${length(l)} m`);
  assert.deepEqual(line([0, 0, 0, 10, 0, 0, 10, 5, 0]), []);
});
