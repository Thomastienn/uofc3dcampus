import assert from "node:assert/strict";
import { test } from "node:test";
import { cellShape, cellsRound, FLOWER, LAYERS, most } from "./tiles.ts";

const all = () => true;
const cells = (l: (typeof LAYERS)[number], x: number, z: number, seen = all as (x: number, z: number, r: number) => boolean) => {
  const out = new Float32Array(3 * most(l)), n = cellsRound(l, x, z, seen, out);
  return Array.from({ length: n }, (_, k) => `${out[3 * k]},${out[3 * k + 1]}`);
};

test("the cells cover the reach round the eye, stay in place as it moves, and never outgrow their buffer", () => {
  for (const l of LAYERS) {
    const here = cells(l, 10.2, -3.7), there = new Set(cells(l, 10.9, -3.1));
    assert.ok(here.length <= most(l));
    for (let a = 0; a < 6.28; a += 0.3) // every spot of the rim is in a cell
      assert.ok(here.includes(`${Math.floor((10.2 + l.reach * Math.cos(a)) / l.cell)},${Math.floor((-3.7 + l.reach * Math.sin(a)) / l.cell)}`));
    assert.ok(here.filter((c) => there.has(c)).length > 0.9 * here.length);
  }
});

test("cells out of view are left out", () => assert.deepEqual(cells(LAYERS[0], 0, 0, () => false), []));

test("the draws share the ranks out: the far one the first, the near one the rest", () => {
  const ranks = LAYERS.map((l) => {
    const { at, index } = cellShape(l), r: number[] = [];
    assert.ok(Math.max(...index) < at.length / 4);
    for (let i = 0; i < at.length; i += 4) if (at[i] < FLOWER) r.push(at[i + 1]);
    return [Math.min(...r), Math.max(...r)];
  });
  assert.ok(ranks[0][0] > 0 && ranks[0][1] < ranks[1][0] && ranks[1][1] < 1);
});

test("a normal view has 120 thousand blades at most", () => {
  // a wide window's view, 75 degrees across, and the cells it cuts
  const total = LAYERS.reduce((s, l) => s + l.blades * cells(l, 0.5, 0.5, (x, z, r) => Math.abs(Math.atan2(x, -z)) < 0.65 + r / Math.hypot(x, z)).length, 0);
  assert.ok(total < 120e3, `${total}`);
});
