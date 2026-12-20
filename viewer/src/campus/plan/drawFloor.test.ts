import assert from "node:assert/strict";
import { test } from "node:test";
import { clearOutside } from "./drawFloor.ts";

test("clearOutside clears white reachable from the border, keeps white enclosed by walls", () => {
  // 5x5: white page, black ring at 1..3, white centre
  const w = 5, h = 5, px = new Uint8ClampedArray(w * h * 4).fill(255);
  for (let y = 1; y <= 3; y++) for (let x = 1; x <= 3; x++) if (x !== 2 || y !== 2) px.fill(0, (y * w + x) * 4, (y * w + x) * 4 + 3);
  clearOutside(px, w, h);
  const alpha = (x: number, y: number) => px[(y * w + x) * 4 + 3];
  assert.equal(alpha(0, 0), 0);
  assert.equal(alpha(4, 2), 0);
  assert.equal(alpha(1, 1), 255); // wall
  assert.equal(alpha(2, 2), 255); // enclosed floor
});
