import assert from "node:assert/strict";
import { test } from "node:test";
import { findItems, inset, itemGroups, itemUrl, listItems, sized, type Bookable } from "./bookable.ts";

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

test("the card's list takes a building by code or name, how many it is for, and half a word", () => {
  const big = { ...d, items: [{ ...item(7, "Boardroom", 1, "400"), capacity: 12 }, ...d.items] } as Bookable, of = (q: string) => listItems(big, q, () => "Taylor Family Digital Library").map((i) => i.eid);
  assert.deepEqual([of("").length, of("tfdl"), of("library")], [6, [7, 1, 2, 4, 5], [7, 1, 2, 4, 5]]);
  assert.deepEqual([of("virt"), of("study room").length, of("room for 8"), of("library for 8"), of("craigie")], [[5], 6, [7], [7], []]);
});

test("the list words name every item, roomless ones too", () => {
  assert.deepEqual(eids("bookable"), [1, 2, 3, 4, 5]);
  assert.deepEqual(eids("book"), [1, 2, 3, 4, 5]);
  assert.deepEqual(eids("workroom"), [1, 2, 3, 4, 5]);
});

test("a building narrows the list, and lists nothing on its own", () => {
  const two = { ...d, items: [...d.items, { ...item(7, "214", 1), b: "EEEL", f: "EEEL/F02", label: "214" }] };
  const of = (q: string) => findItems(two, q).map((i) => i.eid);
  assert.deepEqual(of("EEEL workroom"), [7]);
  assert.deepEqual(of("workroom eeel"), [7]);
  assert.deepEqual(of("EEEL 214"), [7]);
  assert.deepEqual(of("TFDL 211"), [2, 1]);
  assert.deepEqual(of("EEEL"), []);
});

test("a room for so many lists the workrooms with that many seats, the smallest first, for no other thing", () => {
  const sized = { ...d, items: [{ ...item(1, "260H", 1), capacity: 10 }, { ...item(2, "210", 1), capacity: 8 }, { ...item(3, "150A", 1), capacity: 4 }, { ...item(4, "VR Studio", 3), capacity: 20 }] } as unknown as Bookable;
  const of = (q: string) => findItems(sized, q).map((i) => i.eid);
  for (const q of ["room for 6 people", "group study room for 6", "book a room 6 people"]) assert.deepEqual(of(q), [2, 1], q);
  for (const q of ["lecture hall for 6", "study room for 6 near ict"]) assert.deepEqual(of(q), [], q);
});

test("inset moves every corner inwards, either winding, the concave corner too", () => {
  // an L: the square 0..10 less its corner 5..10 x 5..10
  const L: [number, number][] = [[0, 0], [10, 0], [10, 5], [5, 5], [5, 10], [0, 10]];
  const near = (a: [number, number][], b: [number, number][]) => a.forEach(([x, z], i) => assert.ok(Math.hypot(x - b[i][0], z - b[i][1]) < 1e-9, `${a[i]} vs ${b[i]}`));
  const want: [number, number][] = [[1, 1], [9, 1], [9, 4], [4, 4], [4, 9], [1, 9]];
  near(inset(L, 1), want);
  near(inset([...L].reverse(), 1), [...want].reverse());
});

test("the list goes by kind and building, what is alone of its kind last, and says once for how many", () => {
  const all = [["211C", 1, 4], ["211D", 1, 4], ["VR Studio", 3, 6], ["Mac1", 2, 1], ["Mac2", 2, 3]].map(([name, gid, capacity], n) => ({ ...item(n, name as string, gid as number, "340"), capacity: capacity as number }));
  const of = (items: typeof all) => itemGroups({ ...d, items: all } as Bookable, items as Bookable["items"]).map((g) => [g.title, g.line]);
  assert.deepEqual(of(all), [["Workrooms", "2 in TFDL · 4 people each"], ["Mac Pro Workstations", "2 in TFDL · up to 3 people"], ["Other spaces", "1 space · 6 people"]]);
  assert.deepEqual(of(all.slice(0, 1)), [["Workrooms", "1 in TFDL · 4 people"]]);
  const lost = all.slice(0, 2).map(({ b, ...i }) => i) as unknown as Bookable["items"];
  assert.deepEqual(itemGroups({ ...d, items: lost } as Bookable, lost).map((g) => g.line), ["2 spaces · 4 people each"], "no building known");
});

test("a room for groups said to hold 1 says no number; a workstation for 1 does", () => {
  const items = [["ICT 216A", 1, 1], ["ICT 216B", 1, 4], ["Mac1", 2, 1]].map(([name, gid, capacity], n) => ({ ...item(n, name as string, gid as number), capacity }));
  assert.deepEqual(sized({ ...d, groups: { ...d.groups, 1: { name: "Group Study Rooms" } }, items } as unknown as Bookable).items.map((i) => i.capacity), [undefined, 4, 1]);
});

test("itemUrl: the library's page, or another site's with a time picked", () => {
  assert.equal(itemUrl(7), "https://workrooms.ucalgary.ca/space/7");
  assert.equal(itemUrl(7, "https://eng.example", "2027-01-06 14:00:00"), "https://eng.example/space/7?date=2027-01-06%2014%3A00%3A00");
});
