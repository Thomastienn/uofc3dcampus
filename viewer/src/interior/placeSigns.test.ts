import assert from "node:assert/strict";
import { test } from "node:test";
import { ATLAS_W, packSigns } from "./placeSigns.ts";

test("name boards pack into the atlas without overlapping", () => {
  const { at, height, rowPx } = packSigns([3, 3, 3, 0.9, 2.4, 3, 1.2, 100]);
  for (const [i, [x, y, w]] of at.entries()) {
    assert.ok(x >= 0 && x + w <= ATLAS_W && y >= 0 && y + rowPx <= height, `board ${i} outside the atlas`);
    for (const [u, v, k] of at.slice(i + 1)) assert.ok(x + w <= u || u + k <= x || y + rowPx <= v || v + rowPx <= y, `board ${i} overlaps`);
  }
  assert.ok(height > rowPx);
});
