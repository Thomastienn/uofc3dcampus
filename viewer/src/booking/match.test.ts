import assert from "node:assert/strict";
import { test } from "node:test";
import type { BuildingFile } from "../../../schema/floorplan";
import { cleanTerms, itemName, matchBookable, type LibGroup } from "./match.ts";

const sq = [[0, 0], [10, 0], [10, 10], [0, 10]] as [number, number][];
const space = (label: string) => ({ id: `T/F02/${label}`, label, kind: "room", polygon: sq, centroid: [5, 5] });
const T = { id: "TFDL", floors: [{ id: "T/F02", spaces: [space("211"), space("211A"), space("260B")] }] } as unknown as BuildingFile;
const E = { id: "EEEL", floors: [{ id: "E/F02", spaces: [space("214"), space("211")] }] } as unknown as BuildingFile;
const at = { origin: [100, 200], mpp: 0.5 } as never, floors = { "T/F02": at, "E/F02": at };
const buildings = new Map([["TFDL", { d: T, floors }], ["EEEL", { d: E, floors }]]);
const form = (required: string[]) => ({ required, emailDomains: ["@ucalgary.ca"], terms: null });
const groups: LibGroup[] = [
  { lid: 1035, gid: 10, name: "Workrooms", listed: true, form: form(["fname", "lname", "email"]) },
  { lid: 1035, gid: 11, name: "Suites", listed: true, form: form(["fname", "lname", "email", "DOB"]) },
  { lid: 1035, gid: 12, name: "Test", listed: false, form: form(["fname"]) },
];
const items = [
  { eid: 1, title: "260B (Capacity 4)", gid: 10, lid: 1035 },
  { eid: 2, title: "211A (Capacity 4)", gid: 10, lid: 1035 },
  { eid: 3, title: "211 F (Capacity 4)", gid: 10, lid: 1035 },
  { eid: 4, title: "Mac30201 (Capacity 1)", gid: 11, lid: 1035 },
  { eid: 5, title: "test", gid: 12, lid: 1035 },
];
const manual = {
  hide: { 12: "test" },
  rooms: { 2: { building: "TFDL", label: "211", why: "plan older" }, 3: { building: "TFDL", label: "211", why: "plan older" } },
};
const out = matchBookable({ source: "s", fetched: "2026-12-19", groups, items }, manual, buildings);

test("itemName drops the capacity", () => assert.equal(itemName("350H(Screen Casting NOT Available) (Capacity 10)"), "350H(Screen Casting NOT Available)"));

test("matches room numbers, honours manual rooms over a wrong match, keeps unplaced items", () => {
  const by = new Map(out.items.map((i) => [i.eid, i]));
  assert.equal(by.get(1)?.label, "260B");
  assert.equal(by.get(1)?.guess, undefined);
  assert.equal(by.get(2)?.label, "211"); // not the 211A closet
  assert.equal(by.get(2)?.guess, "plan older");
  assert.equal(by.get(4)?.label, undefined); // Mac30201 holds no room number
  assert.ok(by.has(4));
  assert.ok(!by.has(5)); // hidden group
});

test("one room per space, with every item in it and a world ring", () => {
  const r211 = out.rooms.find((r) => r.label === "211")!;
  assert.deepEqual(r211.items, [2, 3]);
  assert.deepEqual(r211.ring[1], [105, 200]);
  assert.equal(out.rooms.length, 2);
});

test("a location's items match rooms of its own building only, and carry its page and locked-room number", () => {
  const group = (lid: number, gid: number): LibGroup => ({ lid, gid, name: "Workrooms", listed: true, form: form([]) });
  const about = "Book a student workroom If the rooms are locked during your booked time, please contact Facilities at (403) 220-7555";
  const { groups: g, items: is } = matchBookable({
    source: "s", fetched: "2026-12-19",
    groups: [{ ...group(1398, 1), page: "https://example.org/eeel", about }, group(1394, 2), group(9, 3)],
    items: [
      { eid: 1, title: "214 (Capacity 4)", gid: 1, lid: 1398 }, { eid: 2, title: "211 (Capacity 1)", gid: 1, lid: 1398 },
      { eid: 3, title: "211 (Capacity 4)", gid: 2, lid: 1394 }, { eid: 4, title: "214 (Capacity 4)", gid: 2, lid: 1394 },
      { eid: 5, title: "211 (Capacity 4)", gid: 3, lid: 9 }, // a location we have no building for
    ],
  }, { hide: {}, rooms: {} }, buildings);
  assert.deepEqual(is.map((i) => i.label && `${i.b} ${i.label}`), ["EEEL 214", "EEEL 211", "TFDL 211", undefined, undefined]);
  assert.equal(g[1].page, "https://example.org/eeel");
  assert.deepEqual(g[1].locked, { phone: "(403) 220-7555", read: "2026-12-19" });
  assert.equal("locked" in g[2] || "page" in g[2], false);
});

test("a room for groups said to hold 1 says no number; a workstation for 1 does", () => {
  const group = (gid: number, name: string): LibGroup => ({ lid: 1035, gid, name, listed: true, form: form([]) });
  const of = [{ eid: 1, title: "ICT 216A", gid: 1, capacity: 1 }, { eid: 2, title: "ICT 216B", gid: 1, capacity: 4 }, { eid: 3, title: "Mac1", gid: 2, capacity: 1 }].map((i) => ({ ...i, lid: 1035 }));
  const { items: is } = matchBookable({ source: "s", fetched: "2026-12-30", groups: [group(1, "Group Study Rooms"), group(2, "Mac Pro Workstations")], items: of }, { hide: {}, rooms: {} }, buildings);
  assert.deepEqual(is.map((i) => i.capacity), [undefined, 4, 1]);
});

test("cleanTerms drops the form tag's tail and the Continue button, decodes entities", () => {
  const raw = 'id="s-lc-eq-terms" method="post" autocomplete="off"> Workrooms: Terms &amp; Conditions The&nbsp;TFDL&nbsp; rooms. User&#39;s ID, today&rsquo;s date, &#x41;&lt;b&gt; &bogus; Continue';
  assert.equal(cleanTerms(raw), "Workrooms: Terms & Conditions The TFDL rooms. User's ID, today’s date, A<b> &bogus;");
  assert.equal(cleanTerms("Plain text, kept as is"), "Plain text, kept as is");
  assert.equal(cleanTerms(""), null);
  assert.equal(cleanTerms(null), null);
  assert.equal(cleanTerms('id="x"> Continue'), null);
});

test("oneTap for groups asking just name and email, or whose questions we read", () => {
  assert.equal(out.groups[10].oneTap, true);
  assert.equal(out.groups[11].oneTap, false);
  const questions = [{ name: "q1", label: "UCID", kind: "text" as const, options: [], required: true }];
  const read = matchBookable({ source: "s", fetched: "2026-12-19", groups: [{ ...groups[1], form: { ...form(["fname", "q1"]), questions } }], items: [] }, manual, buildings);
  assert.equal(read.groups[11].oneTap, true);
  assert.deepEqual(read.groups[11].questions, questions);
  assert.equal(out.groups[12], undefined);
});

test("engineering's rooms go to the building their name says, on their own site and never booked for the visitor", () => {
  const at107 = (id: string) => ({ id, floors: [{ id: `${id}/F01`, spaces: [space("107")] }] }) as unknown as BuildingFile, f = { "ICT/F01": at, "ENG/F01": at };
  const { groups: g, items: is } = matchBookable({
    source: "s", fetched: "2026-12-30",
    groups: [{ lid: 2167, gid: 5, name: "Study", listed: true, site: "https://eng.example", form: { ...form([]), questions: [], redirect: "/spaces/auth" } }],
    items: [{ eid: 1, title: "EN G 107", gid: 5, lid: 2167 }, { eid: 2, title: "ICT 107", gid: 5, lid: 2167 }, { eid: 3, title: "107", gid: 5, lid: 2167 }],
  }, { hide: {}, rooms: {} }, new Map([["ICT", { d: at107("ICT"), floors: f }], ["ENG", { d: at107("ENG"), floors: f }]]));
  assert.deepEqual(is.map((i) => i.b), ["ENG", "ICT", undefined]);
  assert.deepEqual([g[5].oneTap, g[5].signIn, g[5].site], [false, true, "https://eng.example"]);
});
