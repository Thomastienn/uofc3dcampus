import assert from "node:assert/strict";
import { test } from "node:test";
import { apart, grow, rank } from "./declutter.ts";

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

test("a café goes before the bench or picnic table next to it, and both before a room; a route's warning, its stairs and its times before a building's code, and that before one not built yet; a picked one before all", () => {
  const tag = (cls: string, id?: string) => {
    const has = new Set(cls.split(" "));
    return rank({ classList: { contains: (c: string) => has.has(c) } as DOMTokenList, dataset: id ? { id } : {} });
  };
  const order = [tag("tag poi place bench picked"), tag("tag route-locked"), tag("tag route-climb"), tag("tag route-chip"), tag("tag", "MFH"), tag("tag later", "TFDL"), tag("tag poi place cafe"), tag("tag poi place bench"), tag("tag room")];
  assert.deepEqual(order, [...order].sort((a, b) => b - a));
  assert.equal(new Set(order).size, 9);
  assert.equal(tag("tag route-chip picked"), tag("tag route-chip"), "the way picked is the coloured line, and its time is on the card: the stairs on it go first");
  assert.equal(tag("tag poi place outdoor"), tag("tag poi place bench"));
});
