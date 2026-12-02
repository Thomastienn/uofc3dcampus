import assert from "node:assert/strict";
import { test } from "node:test";
import { apart, grow } from "./declutter.ts";

const box = (left: number, top: number, w = 20, h = 10) => ({ left, top, right: left + w, bottom: top + h });

test("apart keeps the first of overlapping rects, and rects clear of every kept one", () => {
  // 1 overlaps 0; 2 overlaps only 1, which was dropped; 3 is within the 2 px gap of 0
  assert.deepEqual(apart([box(0, 0), box(10, 5), box(25, 12), box(0, 11)]), [true, false, true, false]);
  assert.deepEqual(apart([box(0, 0), box(0, 13)]), [true, true]);
  assert.deepEqual(apart([]), []);
});

test("grow keeps rects that much farther apart", () => {
  assert.deepEqual(apart([box(0, 0), box(0, 13)].map((r) => grow(r, 4))), [true, false]);
});
