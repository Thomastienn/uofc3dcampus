import assert from "node:assert/strict";
import { test } from "node:test";
import { terrain, type TerrainFile } from "./terrain.ts";

const win = { datumM: 1100, x0: 0, z0: 0, step: 20, nx: 2, nz: 2, buildings: { AB: 1.5 } };
// 3 x 3 lattice points at x, z = 5, 15, 25; a bump in the middle (2 m), flat 0 elsewhere: the 4 triangles around it
const file: TerrainFile = {
  ...win,
  tin: { x0: 5, z0: 5, step: 10, n: 2, w: 2, h: 2, v: [0, 0, 0, 2, 0, 0, 2, 2, 0, 0, 2, 0, 1, 1, 20], t: [1, 0, 4, 2, 1, 4, 3, 2, 4, 0, 3, 4] },
};
// fetch_terrain.tin() of the 4 x 3 point lattice below (m): a 4 x 4 tile cut to 3 x 2 cells, so some triangles reach past it
const lat = [[0, 0, 0, 0], [0, 2, 0.5, 1], [0, 0, 0, 3]];
const cutFile: TerrainFile = {
  ...win,
  tin: {
    x0: 5, z0: 5, step: 10, n: 4, w: 3, h: 2,
    v: [0, 0, 0, 2, 0, 0, 4, 0, 0, 1, 1, 20, 2, 1, 5, 3, 1, 10, 0, 2, 0, 2, 2, 0, 3, 2, 30],
    t: [6, 7, 3, 1, 0, 3, 2, 1, 5, 0, 6, 3, 5, 1, 4, 3, 7, 4, 5, 7, 8, 7, 5, 4, 1, 3, 4],
  },
};
// area of the xz triangle at p[k], p[k + s], p[k + 2s] (x, then z 2 further on)
const area = (p: ArrayLike<number>, k: number, s = 3) =>
  Math.abs((p[k + s] - p[k]) * (p[k + 2 * s + 2] - p[k + 2]) - (p[k + 2 * s] - p[k]) * (p[k + s + 2] - p[k + 2])) / 2;

test("y is planar on the mesh's triangles and carries the edge on past it", () => {
  const t = terrain(file);
  assert.equal(t.y(15, 15), 2);
  assert.equal(t.y(5, 5), 0);
  assert.equal(t.y(10, 10), 1); // half way from (5, 5) to (15, 15)
  assert.equal(t.y(15, 5), 0);
  assert.equal(t.y(15, -500), 0); // past the edge: the edge's height
  assert.equal(t.y(-500, 15), 0);
  assert.equal(t.base("AB"), 1.5);
  assert.equal(t.base("ZZ"), undefined);
  const c = terrain(cutFile);
  lat.forEach((row, j) => row.forEach((h, i) => assert.ok(Math.abs(c.y(5 + 10 * i, 5 + 10 * j) - h) < 1e-6, `${i}, ${j}`)));
  assert.ok(Math.abs(c.y(1000, 25) - 3) < 1e-6 && Math.abs(c.y(1000, 1000) - 3) < 1e-6);
});

test("drape cuts a fill along the mesh and lays every piece on the surface, keeping its area and height above it", () => {
  for (const f of [file, cutFile]) {
    const t = terrain(f);
    const tri = [-30, -0.9, -30, 90, -0.9, -30, -30, -0.9, 90]; // over the whole mesh and past it, 0.9 m under the plans
    const { pos, col } = t.drape(tri, [1, 0, 0, 1, 0, 0, 1, 0, 0]);
    assert.ok(pos.length / 9 > 8);
    assert.equal(col.length, pos.length);
    let total = 0;
    for (let k = 0; k < pos.length; k += 9) {
      total += area(pos, k);
      for (let v = 0; v < 9; v += 3) assert.ok(Math.abs(pos[k + v + 1] - (-0.9 + t.y(pos[k + v], pos[k + v + 2]))) < 1e-6);
      // planar on the surface: the piece's centre is on it too, so no piece cuts through the ground
      const cx = (pos[k] + pos[k + 3] + pos[k + 6]) / 3, cz = (pos[k + 2] + pos[k + 5] + pos[k + 8]) / 3;
      assert.ok(Math.abs((pos[k + 1] + pos[k + 4] + pos[k + 7]) / 3 - (-0.9 + t.y(cx, cz))) < 1e-6);
    }
    assert.ok(Math.abs(total - area(tri, 0)) < 1e-6);
  }
});

test("drape leaves fills far past a corner of the mesh in one piece", () => {
  const far = [5000, -0.9, 5000, 5100, -0.9, 5000, 5000, -0.9, 5100];
  assert.equal(terrain(cutFile).drape(far, Array(9).fill(1)).pos.length, 9);
});

test("mesh covers the lattice's cells, on the surface, faces up; no file means flat ground", () => {
  const t = terrain(cutFile), { pos, index } = t.mesh();
  let total = 0;
  for (let k = 0; k < index.length; k += 3) {
    const [a, b, c] = [...index.slice(k, k + 3)].map((i) => [pos[3 * i], pos[3 * i + 1], pos[3 * i + 2]]);
    total += area([...a, ...b, ...c], 0);
    assert.ok((b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]) > 0); // normal's y
  }
  assert.ok(Math.abs(total - 30 * 20) < 1e-6);
  for (let i = 0; i < pos.length; i += 3) assert.ok(Math.abs(pos[i + 1] - t.y(pos[i], pos[i + 2])) < 1e-6);
  const flat = terrain(null);
  assert.equal(flat.y(15, 15), 0);
  assert.deepEqual(flat.drape([1, 2, 3], [4]), { pos: [1, 2, 3], col: [4] });
});
