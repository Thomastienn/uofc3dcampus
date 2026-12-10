import assert from "node:assert/strict";
import { test } from "node:test";
import { foundationTris } from "./foundation.ts";

// One wall, x 0..4 at z 0, from y 0 to 3, facing +z (outward), as two triangles; plus a floor triangle at y 0.
const wall = [0, 0, 0, 4, 0, 0, 4, 3, 0, 0, 0, 0, 4, 3, 0, 0, 3, 0];
const floor = [0, 0, 0, 0, 0, -4, 4, 0, 0];
const normal = (t: number[]) => {
  const u = [t[3] - t[0], t[4] - t[1], t[5] - t[2]], w = [t[6] - t[0], t[7] - t[1], t[8] - t[2]];
  return [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
};
const near = (a: number, b: number) => assert.ok(Math.abs(a - b) < 1e-9, `${a} != ${b}`);

test("foundationTris: nothing where the wall foot sits on the ground", () => {
  assert.deepEqual(foundationTris([...wall, ...floor], 0, () => 0), []);
});

test("foundationTris: band from the wall foot to below the lowest ground, behind the wall, facing out", () => {
  const f = foundationTris([...wall, ...floor], 0, (x) => -x / 2); // ground 0 at x 0, -2 at x 4
  assert.equal(f.length, 18); // one quad; the floor triangle has no foot
  const ys = f.filter((_, i) => i % 3 === 1), zs = f.filter((_, i) => i % 3 === 2);
  near(Math.max(...ys), 0.3);
  near(Math.min(...ys), -2.3);
  for (const z of zs) near(z, -0.1);
  for (const t of [f.slice(0, 9), f.slice(9)]) assert.ok(normal(t)[2] > 0);
});

test("foundationTris: faces out on a wall wound the other way", () => {
  const back = [4, 0, 0, 0, 0, 0, 0, 3, 0, 4, 0, 0, 0, 3, 0, 4, 3, 0]; // faces -z
  const f = foundationTris(back, 0, () => -1);
  assert.equal(f.length, 18);
  for (const z of f.filter((_, i) => i % 3 === 2)) near(z, 0.1);
  for (const t of [f.slice(0, 9), f.slice(9)]) assert.ok(normal(t)[2] < 0);
});
