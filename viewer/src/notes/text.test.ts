import assert from "node:assert/strict";
import { test } from "node:test";
import { buildingOf, month, nameOf, shownOn } from "./text.ts";

test("a building's card has the notes of all in it, any other card its own", () => {
  const cafe = "Good Earth @-28,40,MSC/F02";
  assert.deepEqual(["ICT", "ICT 114", cafe, "Bench @1,-2"].map(buildingOf), ["ICT", "ICT", "MSC", ""]);
  assert.ok(shownOn("ICT", "ICT 114") && shownOn("ICT", "ICT") && shownOn("MSC", cafe) && shownOn(cafe, cafe));
  assert.ok(!shownOn("ICT 114", "ICT") && !shownOn("ICT", "ICTB 1") && !shownOn("ICT 114", "ICT 115"));
  assert.equal(nameOf(cafe), "Good Earth");
});

test("a note's month has its year", () => assert.match(month("2014-04-09"), /Apr.* 2014/));
