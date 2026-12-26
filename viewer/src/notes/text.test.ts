import assert from "node:assert/strict";
import { test } from "node:test";
import { left, month } from "./text.ts";

test("a place shows its latest note before any moment, and places with notes come first", () => {
  const out = left(
    [{ n: 3, place: "TFDL", text: "new", day: "2026-12-26" }, { n: 1, place: "TFDL", text: "old", day: "2020-01-02" }],
    [{ place: "MS", what: "nap", n: 4, day: "2026-12-20" }, { place: "TFDL", what: "lost", n: 9, day: "2026-12-26" }], () => false);
  assert.deepEqual(out.map(({ place, text, n, note }) => [place, text, n, note]), [["TFDL", "new", 2, true], ["MS", "4 people fell asleep here", 4, false]]);
});

test("a note's month has its year", () => assert.match(month("2014-04-09"), /Apr.* 2014/));
