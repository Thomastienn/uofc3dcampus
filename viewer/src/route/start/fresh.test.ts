import assert from "node:assert/strict";
import { test } from "node:test";
import { fresh } from "./fresh.ts";

test("only a recent and close fix starts a route unasked", () => {
  const now = 1_800_000_000_000;
  assert.equal(fresh({ timestamp: now - 5_000, accuracy: 20 }, now), true);
  assert.equal(fresh({ timestamp: now - 30 * 60_000, accuracy: 20 }, now), false, "from before the phone slept");
  assert.equal(fresh({ timestamp: now, accuracy: 1500 }, now), false, "a guess from the network");
  assert.equal(fresh(null, now), false);
});
