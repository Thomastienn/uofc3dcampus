import assert from "node:assert/strict";
import { test } from "node:test";
import { buildingOf, floorOf, month, nameOf, placeKey, shownOn, tidy, wrong } from "./text.ts";

test("a building's card has the notes of all in it, any other card its own", () => {
  const cafe = placeKey("Good Earth", "MSC/F02")!;
  assert.deepEqual(["ICT", "ICT 114", cafe, "Spire @"].map(buildingOf), ["ICT", "ICT", "MSC", ""]);
  assert.ok(shownOn("ICT", "ICT 114") && shownOn("ICT", "ICT") && shownOn("MSC", cafe) && shownOn(cafe, cafe));
  assert.ok(!shownOn("ICT 114", "ICT") && !shownOn("ICT", "ICTB 1") && !shownOn("ICT 114", "ICT 115"));
  assert.deepEqual([nameOf(cafe), floorOf(cafe), nameOf("Spire @"), floorOf("ICT 114")], ["Good Earth", "MSC/F02", "Spire", ""]);
});

test("a note's month has its year", () => assert.match(month("2014-04-09"), /Apr.* 2014/));

test("years and a missing space are fine; numbers and links are not", () => {
  for (const ok of ["class of 2014 - 2018", "Thank you.Me too", "room 114 at 10:30, 2 floors up"]) assert.equal(wrong(ok), "", ok);
  for (const bad of ["call 403 555 0182", "555-0182", "+44 20 7946 0958", "spam.com", "SPAM.COM", "bit.ly/x", "www.x", "me@mail.ca"]) assert.notEqual(wrong(bad), "", bad);
});

test("tidy: hidden marks go, joined emoji stay", () => {
  assert.equal(tidy(" a\u200bb\u202ec\n d\u200de "), "abc de");
  for (const e of ["👩‍🎓", "👩🏽‍🎓", "🏳️‍🌈"]) assert.equal(tidy(e), e);
});
