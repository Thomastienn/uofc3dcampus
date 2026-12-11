import assert from "node:assert/strict";
import { test } from "node:test";
import { findItems, inRing, inset, type Bookable } from "./bookable.ts";

const item = (eid: number, name: string, gid: number, label?: string) => ({ eid, name, gid, lid: 1, ...(label && { b: "TFDL", f: "TFDL/F02", label }) });
const d = {
  source: "", rooms: [],
  groups: { 1: { name: "Workrooms" }, 2: { name: "Mac Pro Workstations" }, 3: { name: "Virtual Reality" } },
  items: [item(1, "211C", 1, "211"), item(2, "211 F", 1, "211"), item(3, "210", 1), item(4, "Mac30201", 2, "340"), item(5, "VR Studio (340F)", 3, "340F")],
} as unknown as Bookable;
const casting = { ...d, items: [item(6, "211B(Screen Casting NOT Available)", 1, "211"), ...d.items] };
const eids = (q: string) => findItems(d, q).map((i) => i.eid);

test("an item is found by its name or its group's", () => {
  assert.deepEqual(eids("211C"), [1]);
  assert.deepEqual(eids("211f"), [2], "\"211 F\" as typed without the space");
  assert.deepEqual(eids("211"), [2, 1], "not 210; \"211 F\" names 211 whole, so first");
  assert.deepEqual(eids("mac30201"), [4]);
  assert.deepEqual(eids("VR Studio"), [5]);
  assert.deepEqual(eids("virtual reality"), [5]);
  assert.deepEqual(eids("  "), []);
  assert.deepEqual(eids("craigie"), []);
  assert.equal(findItems(casting, "211C")[0].eid, 1, "211C before 211B, which \"211\" + \"c(asting)\" also matches");
});

test("the list words name every item, roomless ones too", () => {
  assert.deepEqual(eids("bookable"), [1, 2, 3, 4, 5]);
  assert.deepEqual(eids("book"), [1, 2, 3, 4, 5]);
  assert.deepEqual(eids("workroom"), [1, 2, 3, 4, 5]);
});

test("inRing: inside, outside, and the notch of a concave room", () => {
  // an L: the square 0..10 less its corner 5..10 x 5..10
  const L: [number, number][] = [[0, 0], [10, 0], [10, 5], [5, 5], [5, 10], [0, 10]];
  assert.ok(inRing(2, 2, L));
  assert.ok(inRing(8, 2, L));
  assert.ok(inRing(2, 8, L));
  assert.ok(!inRing(8, 8, L), "the notch");
  assert.ok(!inRing(-1, 5, L));
  assert.ok(!inRing(5, 11, L));
});

test("inset moves every corner inwards, either winding, the concave corner too", () => {
  const L: [number, number][] = [[0, 0], [10, 0], [10, 5], [5, 5], [5, 10], [0, 10]];
  const near = (a: [number, number][], b: [number, number][]) => a.forEach(([x, z], i) => assert.ok(Math.hypot(x - b[i][0], z - b[i][1]) < 1e-9, `${a[i]} vs ${b[i]}`));
  const want: [number, number][] = [[1, 1], [9, 1], [9, 4], [4, 4], [4, 9], [1, 9]];
  near(inset(L, 1), want);
  near(inset([...L].reverse(), 1), [...want].reverse());
});
