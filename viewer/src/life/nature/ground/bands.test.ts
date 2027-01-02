import assert from "node:assert/strict";
import { test } from "node:test";
import { BANDS_GLSL, COURTS, RUN } from "./bands.ts";

test("the run of bands ends pale, so one run can follow another, and is near half dark", () => {
  assert.equal(RUN.length % 2, 0);
  const sum = (v: number[]) => v.reduce((s, w) => s + w, 0), dark = sum(RUN.filter((_, i) => i % 2 === 0)) / sum(RUN);
  assert.ok(dark > 0.4 && dark < 0.6, String(dark));
});

test("every plain walk starts or ends in the bands it is kept out of", () => {
  for (const c of COURTS)
    for (const [a, b, a2, b2, r] of c.off)
      assert.ok(c.on.some(([a0, a1, b0, b1]) => [[a, b], [a2, b2]].some(([x, y]) => x > a0 - r && x < a1 + r && y > b0 - r && y < b1 + r)), `${a},${b}`);
});

test("every number in the shader is a float: GLSL takes no whole one there", () => {
  assert.deepEqual(BANDS_GLSL.replace(/\/\/.*/g, "").match(/(?<![\w.])\d+(?![\w.])/g), null);
});
