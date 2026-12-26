import assert from "node:assert/strict";
import { test } from "node:test";
import { latest, month } from "./text.ts";

test("each place has its latest note and how many, the place with the latest first", () => {
  const note = (n: number, place: string, text: string) => ({ n, place, text, day: "2026-12-26" });
  assert.deepEqual(latest([note(1, "TFDL", "old"), note(2, "MS", "a"), note(3, "TFDL", "new")]).map(({ place, text, count }) => [place, text, count]), [["TFDL", "new", 2], ["MS", "a", 1]]);
});

test("a note's month has its year", () => assert.match(month("2014-04-09"), /Apr.* 2014/));
