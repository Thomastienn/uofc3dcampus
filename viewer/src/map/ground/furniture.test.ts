import assert from "node:assert/strict";
import { test } from "node:test";
import { row } from "./furniture.ts";

test("a row spaces n items evenly from start to end, both ends included", () => {
  const r = row("bench", [51, -114], [51.0004, -114.0002], 3, 90);
  assert.deepEqual(r.map((i) => i.at), [[51, -114], [51.0002, -114.0001], [51.0004, -114.0002]]);
  assert.ok(r.every((i) => i.kind === "bench" && i.dir === 90));
  assert.deepEqual(row("bench", [51, -114], [52, -113], 1, 0).map((i) => i.at), [[51, -114]]);
});
