import assert from "node:assert/strict";
import { test } from "node:test";
import { atOnce } from "../../paced.ts";
import { distances, fill } from "./raster.ts";

test("a pixel's distance to the nearest wall, none out of reach", () => {
  const grid = { w: 40, h: 30, x0: -1, z0: 2, scale: 10 }, walls = [0, 3, 2, 3, 0, 3, 1.5, 4.5, 2.5, 2.2, 2.5, 4], reach = 0.6;
  const out = new Float32Array(grid.w * grid.h).fill(Infinity);
  atOnce(distances(grid, walls, reach, (i, d) => { out[i] = Math.min(out[i], d); }));
  for (let j = 0; j < grid.h; j++) for (let k = 0; k < grid.w; k++) {
    const x = grid.x0 + (k + 0.5) / 10, z = grid.z0 + (j + 0.5) / 10;
    let d = Infinity;
    for (let i = 0; i < walls.length; i += 4) for (let t = 0; t <= 1; t += 1 / 1024)
      d = Math.min(d, Math.hypot(walls[i] + t * (walls[i + 2] - walls[i]) - x, walls[i + 1] + t * (walls[i + 3] - walls[i + 1]) - z));
    const got = out[j * grid.w + k] / 10;
    if (d < reach - 0.001) assert.ok(Math.abs(got - d) < 0.002, `${k}, ${j}: ${got}, not ${d}`);
    if (got < Infinity) assert.ok(Math.abs(got - d) < 0.002);
  }
});

test("a ring is filled, the one inside it left out", () => {
  const box = (a: number, b: number) => [a, a, b, a, b, a, b, b, b, b, a, b, a, b, a, a], on = new Uint8Array(100);
  fill({ w: 10, h: 10, x0: 0, z0: 0, scale: 1 }, [...box(1, 8), ...box(3, 5)], (from, to) => on.fill(1, from, to));
  assert.equal(on.reduce((s, v) => s + v), 49 - 4);
  assert.deepEqual([on[11], on[0], on[33], on[55]], [1, 0, 0, 1]);
});
