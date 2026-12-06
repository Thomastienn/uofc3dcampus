import assert from "node:assert/strict";
import { test } from "node:test";
import { leafMap, pileSpots, WIND } from "./leafmap.ts";

test("leaf map: thickest just downwind of a lone tree, fading out over tens of metres, none far off", () => {
  const m = leafMap([{ x: 0, z: 0, r: 4 }])!;
  const at = (x: number, z: number, c: number) => m.data[(Math.floor((z - m.z0) / m.cell) * m.w + Math.floor((x - m.x0) / m.cell)) * 4 + c];
  const up = at(-5 * WIND[0], -5 * WIND[1], 1), down = at(5 * WIND[0], 5 * WIND[1], 1);
  assert.ok(down > up, `downwind ${down} over upwind ${up}`);
  assert.ok(at(0, 0, 0) > at(12, 0, 0), "near spread falls off within a crown or two");
  assert.ok(at(40, 0, 2) > 0, "far spread reaches between groves");
  assert.equal(at(95, 95, 0), 0);
});

test("leaf map: a grove covers more than a lone tree", () => {
  const grove = Array.from({ length: 25 }, (_, i) => ({ x: (i % 5) * 7, z: Math.floor(i / 5) * 7, r: 4 }));
  const g = leafMap(grove)!, one = leafMap([{ x: 14, z: 14, r: 4 }])!;
  const mid = (m: typeof g) => m.data[(Math.floor((16 - m.z0) / m.cell) * m.w + Math.floor((16 - m.x0) / m.cell)) * 4 + 1];
  assert.ok(mid(g) > mid(one) + 50);
  assert.equal(leafMap([]), undefined);
});

test("piles: by some trees, clear of every trunk, capped, the same each time", () => {
  const trees = Array.from({ length: 400 }, (_, i) => ({ x: (i % 20) * 9, z: Math.floor(i / 20) * 9, r: 3 }));
  const a = pileSpots(trees, 1000);
  assert.ok(a.length > 30 && a.length < 160, `${a.length}`);
  for (const [x, z, , sx, sz, k] of a) {
    assert.ok(trees.every((t) => Math.hypot(t.x - x, t.z - z) >= 1.5));
    assert.ok(sx >= 0.8 && sz <= 1.25 && [0, 1, 2].includes(k));
  }
  assert.deepEqual(pileSpots(trees, 1000), a);
  assert.ok(pileSpots(trees, 20).length <= 20);
});
