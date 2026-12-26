import assert from "node:assert/strict";
import { test } from "node:test";
import { atOnce } from "../../../paced.ts";
import { relief, SIZE } from "./relief.ts";

test("relief: each layer is level and of middling height and tone on average, so its far mips change nothing", () => {
  const data = atOnce(relief()), n = SIZE * SIZE;
  assert.equal(data.length, 4 * n * 4);
  for (let layer = 0; layer < 4; layer++)
    for (let c = 0; c < 4; c++) {
      let sum = 0, low = 255, high = 0;
      for (let i = 0; i < n; i++) {
        const v = data[4 * (layer * n + i) + c];
        (sum += v), (low = Math.min(low, v)), (high = Math.max(high, v));
      }
      assert.ok(Math.abs(sum / n - 127.5) < 4, `layer ${layer} channel ${c} averages ${sum / n}`);
      assert.ok(high - low > 40, `layer ${layer} channel ${c} is flat`);
    }
});
