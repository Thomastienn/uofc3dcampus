import assert from "node:assert/strict";
import { test } from "node:test";
import { aboveSubject, nothingMatches } from "./results.ts";

test("nothing matches only when the empty list is for the query typed", () => {
  assert.equal(nothingMatches("Good Earth", "Good Earth", 0), true);
  assert.equal(nothingMatches("Good Earth", "", 0), false); // list still for the old query
  assert.equal(nothingMatches("Good Earth", "Good Earth", 3), false);
});

test("above a subject's courses go only the places called by its code", () => {
  assert.equal(aboveSubject("art", [["Art Building"], ["Art Parkade"], ["Bench"]]), 2);
  assert.equal(aboveSubject("math", [["Mathematical Sciences", "Math Sciences"]]), 3);
  assert.equal(aboveSubject("cpsc", [["Cascade Hall"], ["Cascade Athletic Courts"]]), 0);
  assert.equal(aboveSubject("cpsc", []), 3);
});
