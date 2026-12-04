import assert from "node:assert/strict";
import { test } from "node:test";
import { fbm, quantile } from "./noise.ts";

test("fbm is 0..1, repeatable and tiles", () => {
  const n = 64, a = fbm(n, 7);
  assert.deepEqual(a, fbm(n, 7));
  assert.ok(a.every((v) => v >= 0 && v <= 1));
  // the step across the wrap (last column to first) is no bigger than steps inside the tile
  let wrap = 0, inner = 0;
  for (let y = 0; y < n; y++) {
    wrap = Math.max(wrap, Math.abs(a[y * n + n - 1] - a[y * n]));
    inner = Math.max(inner, Math.abs(a[y * n + 1] - a[y * n]));
  }
  assert.ok(wrap <= inner * 1.5 + 0.02, `wrap ${wrap} inner ${inner}`);
});

test("quantile splits the samples", () => {
  const a = fbm(64, 3), q = quantile(a, 0.65);
  const above = a.filter((v) => v > q).length / a.length;
  assert.ok(Math.abs(above - 0.35) < 0.01, `${above}`);
});
