import { test } from "node:test";
import assert from "node:assert/strict";
import { summary } from "./perf.ts";

test("summary gives mean, p95 and max, zeros when empty", () => {
  assert.deepEqual(summary([]), { mean: 0, p95: 0, max: 0 });
  const ms = Array.from({ length: 100 }, (_, i) => i + 1); // 1..100
  assert.deepEqual(summary(ms.reverse()), { mean: 50.5, p95: 96, max: 100 });
});
