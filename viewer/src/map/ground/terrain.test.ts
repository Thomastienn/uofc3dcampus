import assert from "node:assert/strict";
import { test } from "node:test";
import { terrain, type TerrainFile } from "./terrain.ts";

// 3 x 3 grid points at x, z = 5, 15, 25; a bump in the middle (2 m), flat 0 elsewhere
const file: TerrainFile = { datumM: 1100, x0: 0, z0: 0, step: 10, nx: 3, nz: 3, buildings: { AB: 1.5 }, heights: [0, 0, 0, 0, 20, 0, 0, 0, 0] };
const area = (p: number[], k: number) => Math.abs((p[k + 3] - p[k]) * (p[k + 8] - p[k + 2]) - (p[k + 6] - p[k]) * (p[k + 5] - p[k + 2])) / 2;

test("y passes through the grid points, splits cells on the diagonal and carries the edge on past the grid", () => {
  const t = terrain(file);
  assert.equal(t.y(15, 15), 2);
  assert.equal(t.y(5, 5), 0);
  assert.equal(t.y(10, 10), 1); // on the diagonal from (5, 5) to (15, 15)
  assert.equal(t.y(15, 5), 0);
  assert.equal(t.y(15, -500), 0); // past the edge: the edge's height
  assert.equal(t.y(-500, 15), 0);
  assert.equal(t.base("AB"), 1.5);
  assert.equal(t.base("ZZ"), undefined);
});

test("drape cuts a fill along the grid and lays every piece on the surface, keeping its area and height above it", () => {
  const t = terrain(file);
  const tri = [-10, -0.9, -10, 40, -0.9, -10, -10, -0.9, 40]; // one triangle over the whole grid, 0.9 m under the plans
  const { pos, col } = t.drape(tri, [1, 0, 0, 1, 0, 0, 1, 0, 0]);
  assert.ok(pos.length / 9 > 8);
  assert.equal(col.length, pos.length);
  let total = 0;
  for (let k = 0; k < pos.length; k += 9) {
    total += area(pos, k);
    for (let v = 0; v < 9; v += 3) assert.ok(Math.abs(pos[k + v + 1] - (-0.9 + t.y(pos[k + v], pos[k + v + 2]))) < 1e-9);
    // planar on the surface: the piece's centre is on it too, so no piece cuts through the ground
    const cx = (pos[k] + pos[k + 3] + pos[k + 6]) / 3, cz = (pos[k + 2] + pos[k + 5] + pos[k + 8]) / 3;
    assert.ok(Math.abs((pos[k + 1] + pos[k + 4] + pos[k + 7]) / 3 - (-0.9 + t.y(cx, cz))) < 1e-9);
  }
  assert.ok(Math.abs(total - area(tri, 0)) < 1e-6);
});

test("drape leaves fills far from the grid in one piece", () => {
  const far = [5000, -0.9, 5000, 5100, -0.9, 5000, 5000, -0.9, 5100];
  assert.equal(terrain(file).drape(far, Array(9).fill(1)).pos.length, 9);
});

test("mesh faces up and no file means flat ground", () => {
  const { pos, index } = terrain(file).mesh();
  assert.equal(pos.length, 27);
  assert.equal(index.length, 2 * 2 * 2 * 3);
  const [a, b, c] = index.slice(0, 3).map((i) => [pos[3 * i], pos[3 * i + 1], pos[3 * i + 2]]);
  const e1 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], e2 = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
  assert.ok(e1[2] * e2[0] - e1[0] * e2[2] > 0); // normal's y
  const flat = terrain(null);
  assert.equal(flat.y(15, 15), 0);
  assert.deepEqual(flat.drape([1, 2, 3], [4]), { pos: [1, 2, 3], col: [4] });
});

test("onPad keeps only the ground on the level pad, at its own height", () => {
  const t = terrain(file); // level at 0 except around the bump at (15, 15)
  const g = { fillPos: [-10, -0.4, -10, 40, -0.4, -10, -10, -0.4, 40], fillCol: Array(9).fill(1), linePos: [0, -0.25, -5, 30, -0.25, -5, 0, -0.25, 15, 30, -0.25, 15], lineCol: Array(12).fill(1) };
  const whole = area(g.fillPos, 0);
  t.onPad(g, 0);
  let kept = 0;
  for (let k = 0; k < g.fillPos.length; k += 9) {
    kept += area(g.fillPos, k);
    for (let v = 0; v < 9; v += 3) {
      assert.equal(g.fillPos[k + v + 1], -0.4);
      assert.ok(Math.abs(t.y(g.fillPos[k + v], g.fillPos[k + v + 2])) < 1e-9);
    }
  }
  assert.ok(kept > 0 && kept < whole);
  assert.deepEqual(g.linePos, [0, -0.25, -5, 30, -0.25, -5]); // the line over the bump is dropped
  assert.equal(g.fillCol.length, g.fillPos.length);
});
