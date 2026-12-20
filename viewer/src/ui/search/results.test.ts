import assert from "node:assert/strict";
import { test } from "node:test";
import { nothingMatches } from "./results.ts";

test("nothing matches only when the empty list is for the query typed", () => {
  assert.equal(nothingMatches("Good Earth", "Good Earth", 0), true);
  assert.equal(nothingMatches("Good Earth", "", 0), false); // list still for the old query
  assert.equal(nothingMatches("Good Earth", "Good Earth", 3), false);
});
