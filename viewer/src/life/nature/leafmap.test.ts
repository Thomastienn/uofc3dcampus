import assert from "node:assert/strict";
import { test } from "node:test";
import { leafMap, pileSpots, stacked, WIND } from "./leafmap.ts";
import { drifts, fill } from "./shelter.ts";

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

const grid = (w: number, h: number) => ({ x0: 0, z0: 0, cell: 2, w, h, data: new Uint8Array(w * h) });

test("piles: more and bigger where the leaves lie thick, clear of every trunk, capped, the same each time", () => {
  const grove = Array.from({ length: 100 }, (_, i) => ({ x: (i % 10) * 6, z: Math.floor(i / 10) * 6, r: 4 }));
  const lone = [{ x: 400, z: 400, r: 3 }], trees = [...grove, ...lone], m = leafMap(trees)!;
  const a = pileSpots(trees, m, undefined, 5000);
  const near = (cx: number, cz: number, d: number) => a.filter(([x, z]) => Math.hypot(x - cx, z - cz) < d);
  const g = near(27, 27, 30), l = near(400, 400, 30);
  assert.ok(g.length > 20 && g.length > 4 * l.length, `${g.length} in the grove, ${l.length} by the lone tree`);
  assert.equal(near(250, 250, 60).length, 0, "none on bare ground");
  const big = (p: number[][]) => Math.max(...p.map((q) => q[3]));
  assert.ok(big(g) > 1.4, `widest ${big(g)}`);
  assert.ok(Math.max(...g.map((q) => q[4] * 0.5)) > 0.4, "some half a metre tall");
  for (const [x, z, , sx, sy, sz, k] of a) {
    assert.ok(trees.every((t) => Math.hypot(t.x - x, t.z - z) >= 1));
    assert.ok(sx > 0 && sy > 0 && sz > 0 && sy < sx * 1.2 && [0, 1, 2].includes(k));
  }
  assert.deepEqual(pileSpots(trees, m, undefined, 5000), a);
  assert.ok(pileSpots(trees, m, undefined, 20).length <= 20);
  assert.deepEqual(pileSpots([], undefined, undefined, 20), []);
});

test("drifts: deep in a building's lee, a band on its windward face, none inside or far off", () => {
  const g = grid(100, 100);
  fill(g, [80, 80, 120, 80, 120, 120]), fill(g, [80, 80, 120, 120, 80, 120]); // a 40 m block, two triangles
  assert.equal(g.data[50 * 100 + 50], 1, "inside filled");
  const d = drifts(g), at = (x: number, z: number) => d[Math.floor(z / 2) * 100 + Math.floor(x / 2)];
  assert.equal(at(100, 100), 0, "none inside");
  assert.ok(at(123, 100) > 150, `lee against the wall ${at(123, 100)}`);
  assert.ok(at(123, 100) > at(130, 100) && at(130, 100) > at(140, 100), "thinning out downwind");
  assert.ok(at(78, 100) > 100, `windward band ${at(78, 100)}`);
  assert.equal(at(20, 20), 0);
  // a wall edge-on from above (a vertical triangle) still marks its line
  const v = grid(50, 50);
  fill(v, [10, 10, 60, 10, 10, 10]);
  assert.ok(v.data[5 * 50 + 15] && v.data[5 * 50 + 25]);
});

test("piles: windrows in a wall's lee, along it, none in the building", () => {
  const g = grid(100, 100);
  fill(g, [80, 40, 90, 40, 90, 160]), fill(g, [80, 40, 90, 160, 80, 160]); // a long wall north-south
  const a = pileSpots([], undefined, { ...g, drift: drifts(g) }, 5000);
  assert.ok(a.length > 5, `${a.length}`);
  for (const [x, z, yaw, , , , k] of a) {
    assert.ok(!(x > 80 && x < 90 && z > 40 && z < 160), "not inside");
    if (k === 1 && z > 50 && z < 150) assert.ok(Math.abs(Math.cos(yaw)) < 0.5, "windrow runs north-south along the wall");
  }
  assert.ok(a.filter(([x]) => x > 90).length > a.filter(([x]) => x < 80).length, "more in the lee than windward");
});

test("two maps in one texture: each is found whole where its place says, and a missing one takes no room", () => {
  const a = { w: 3, h: 2, data: Uint8Array.from([1, 2, 3, 4, 5, 6]) }, b = { w: 5, h: 1, data: Uint8Array.from([7, 8, 9, 10, 11]) };
  for (const maps of [[a, b], [undefined, b], [a, undefined]]) {
    const s = stacked(maps);
    maps.forEach((m, k) => {
      const [x, y, w, h] = s.places[k];
      if (!m) return assert.deepEqual([x, y, w, h], [0, 0, 0, 0]);
      assert.deepEqual([Math.round(w * s.w), Math.round(h * s.h)], [m.w, m.h]);
      m.data.forEach((v, i) => assert.equal(s.data[(Math.round(y * s.h) + Math.floor(i / m.w)) * s.w + Math.round(x * s.w) + (i % m.w)], v));
    });
  }
  assert.equal(stacked([undefined, undefined]).data.length, 1);
});
