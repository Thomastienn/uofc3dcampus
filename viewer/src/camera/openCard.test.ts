import assert from "node:assert/strict";
import { test } from "node:test";
import { FILTERS, pickedText, type Picked } from "../awards/list.ts";
import type { Program } from "../courses/degrees/degrees.ts";
import { timeText } from "../courses/pulse/live.ts";
import type { CampusEvent } from "../events/read.ts";
import type { Person } from "../staff/staff.ts";
import { personId } from "../staff/staff.ts";
import { cardQuery, readCard, type CardLink } from "./cardLink.ts";
import { openCard } from "./openCard.ts";

const HOUR = 3600e3, soon = Math.ceil(Date.now() / HOUR) * HOUR + 24 * HOUR;
const event = (title: string, host: string, start: number) => ({ title, host, place: "", tags: [], url: "", start, end: start + HOUR }) as unknown as CampusEvent;
const person = (name: string, url: string, source = "profiles"): Person => ({ name, url: `https://${url}`, source, jobs: [{ title: "Professor" }] });
const plan = (name: string) => ({ name, terms: [] });
const people = [person("Ann Lee", "profiles.ucalgary.ca/ann-lee"), person("Ann Lee", "profiles.ucalgary.ca/ann-lee-1"), person("Bo Ek", "haskayne.ucalgary.ca/all", "haskayne"), person("Cy Fox", "haskayne.ucalgary.ca/all", "haskayne")];
const FILES: Record<string, unknown> = {
  "/course_index.json": { credits: [], subjects: { CPSC: [["331", "Data Structures", 3]] } },
  "/programs.json": { programs: [{ code: "MSBSC", plans: [plan("Fall start"), plan("Co-op")] }, { code: "GO-MIN", plans: [] }] as unknown as Program[] },
  "/student_awards.json": { awards: [{ id: "bursary-0", name: "Bursary" }, { id: "bursary", name: "Bursary" }] },
  "/found/staff.json": { people },
  "/api/events": { portal: { at: 0, events: [event("Bake Sale", "Chess Club", soon), event("Bake Sale", "Go Club", soon), event("Bake Sale", "Go Club", soon + 48 * HOUR), event("Over", "Go Club", soon - 99 * HOUR)] } },
};
let down = true;
globalThis.location ??= { search: "" } as Location;
globalThis.fetch = (async (url: string) => { if (down) throw new TypeError("Failed to fetch"); return Response.json(FILES[url]); }) as typeof fetch;
/** Through the URL, as a shared link goes. */
const open = (l: CardLink) => openCard(readCard(cardQuery(l))!);

test("a file that did not load opens nothing, which is not a miss, and is asked for again", async (t) => {
  t.mock.method(console, "warn", () => {});
  for (const l of [{ card: "course", id: "CPSC 331" }, { card: "degree", id: "MSBSC" }, { card: "award", id: "bursary" }, { card: "person", id: "x" }, { card: "event", id: "Over", at: 1 }] as CardLink[]) assert.equal(await open(l), null, l.card);
  down = false;
});

test("the very one that was shared opens, where others have its name", async () => {
  assert.deepEqual((await open({ card: "course", id: "cpsc 331" }))?.course, { subject: "CPSC", number: "331", title: "Data Structures" });
  for (const p of people) assert.deepEqual((await open({ card: "person", id: personId(p) }))?.person, p);
  assert.deepEqual((await open({ card: "award", id: "bursary" }))?.list, { awards: "", award: { id: "bursary", name: "Bursary" } });
  assert.equal((await open({ card: "degree", id: "MSBSC", plan: "Co-op" }))?.degree?.plan, 1);
  assert.equal((await open({ card: "degree", id: "MSBSC", plan: "Renamed since" }))?.degree?.plan, 0);
  assert.equal((await open({ card: "degree", id: "GO-MIN" }))?.degree?.plan, 0);
});

test("an event opens at the date and by the host that was shared, its other dates under it", async () => {
  const at = async (start: number, by?: string) => { const e = (await open({ card: "event", id: "Bake Sale", at: start, by }))?.event; return e && [e.host, e.start, e.later.map((x) => x.start)]; };
  assert.deepEqual(await at(soon, "Go Club"), ["Go Club", soon, [soon + 48 * HOUR]]);
  assert.deepEqual(await at(soon + 48 * HOUR, "Go Club"), ["Go Club", soon + 48 * HOUR, [soon]]);
  assert.deepEqual((await at(soon))?.[0], "Chess Club");
});

test("what is no longer there says so", async () => {
  for (const l of [{ card: "course", id: "CPSC 999" }, { card: "course", id: "CPSC" }, { card: "degree", id: "X" }, { card: "award", id: "x" }, { card: "person", id: "profiles.ucalgary.ca/x" }, { card: "event", id: "Over", at: soon - 99 * HOUR }, { card: "event", id: "Bake Sale", at: 1 }] as CardLink[]) assert.ok((await open(l))?.miss, l.id);
});

test("a list opens at its words and kind; a kind it does not have shows all", async () => {
  const at = async (id: "clubs" | "dates" | "programs" | "staff" | "book", q?: string, kind?: string) => (await open({ card: "list", id, q, kind }))?.list;
  assert.deepEqual(await at("clubs", "chess"), { club: "chess", kind: undefined });
  assert.deepEqual([await at("clubs", "", "all"), await at("clubs", "", "Interest / Hobby")], ["all", "Interest / Hobby"].map((kind) => ({ club: "", kind })));
  assert.deepEqual([await at("dates", "", "awards"), await at("dates", "", "x")], [{ kind: "awards" }, { kind: null }]);
  assert.deepEqual([await at("programs", "bio", "minor"), await at("programs", "", "x")], [["bio", "minor"], ["", null]].map(([q, kind]) => ({ programs: { q, faculty: undefined, kind } })));
  assert.deepEqual([await at("programs", "", "SC"), await at("programs", "", "SC,minor"), await at("programs", "", "all"), await at("programs", "", "all,doctor")], [["SC", null], ["SC", "minor"], ["all", null], ["all", "doctor"]].map(([faculty, kind]) => ({ programs: { q: "", faculty, kind } })));
  assert.deepEqual([await at("staff", "", "b"), await at("book", "for 6")], [{ staff: { q: "", letter: "b" } }, { book: "for 6" }]);
  assert.ok((await open({ card: "list", id: "busy" }))?.busy);
});

test("the awards open with the filters that were on, How busy at the half hour that was picked; junk is dropped", async () => {
  const awards = async (kind: string) => (await open({ card: "list", id: "awards", kind }))?.list, picked: Picked = { faculties: "Medicine (non MD)", years: "1st", special: "Single parents" };
  assert.deepEqual(await awards(pickedText(picked)), { awards: "", picked });
  assert.deepEqual(await awards("Nope,1st"), { awards: "", picked: { years: "1st" } });
  const options = FILTERS.flatMap((f): string[] => [...f.options]);
  assert.equal(new Set(options).size, options.length); // a link tells them apart by name alone
  const busy = async (kind: string) => (await open({ card: "list", id: "busy", kind }))?.busy?.picked, time = { date: "2027-01-12", slot: 28 };
  assert.deepEqual([await busy(timeText(time)), await busy(timeText(null)), await busy("2027-01-12.48"), await busy("noon")], [time, null, null, null]);
});
