import assert from "node:assert/strict";
import { test } from "node:test";
import { BANDS_GLSL, bandTexels, COURTS, slabRows } from "./bands.ts";

const areas = COURTS.flatMap((c) => c.areas);

test("every column has all the rows of its area, one column between each two seams, and some of them dark", () => {
  for (const a of areas) {
    assert.equal(a.columns.length, a.seams.length + 1);
    for (const runs of a.columns) assert.equal(slabRows(runs).length, a.rows);
    const rows = a.columns.flatMap(slabRows), dark = rows.filter(Boolean).length / rows.length;
    assert.ok(dark > 0.1 && dark < 0.7, `${a.box}: ${dark}`);
  }
});

test("the texels count the dark rows before each row, and fit the noise texture", () => {
  const t = bandTexels(), rows = slabRows(areas[0].columns[0]);
  assert.ok(t.length / 2 <= 256 * 256);
  assert.equal(t.length / 2, areas.reduce((s, a) => s + (a.rows + 1) * a.columns.length, 0));
  assert.deepEqual([...t.slice(0, 2 * rows.length)].filter((_, i) => i % 2), rows.map((v) => v * 255));
  assert.equal(t[2 * rows.length], rows.filter(Boolean).length % 256);
});

test("every plain walk starts or ends in the bands it is kept out of", () => {
  for (const c of COURTS)
    for (const [a, b, a2, b2, r] of c.off)
      assert.ok(c.areas.some(({ box: [a0, a1, b0, b1] }) => [[a, b], [a2, b2]].some(([x, y]) => x > a0 - r && x < a1 + r && y > b0 - r && y < b1 + r)), `${a},${b}`);
});

test("every number in the shader is a float but the level texelFetch reads: GLSL takes no whole one elsewhere", () => {
  assert.deepEqual(BANDS_GLSL.replace(/\/\/.*/g, "").replace(", 0).ba", ").ba").match(/(?<![\w.])\d+(?![\w.])/g), null);
});
