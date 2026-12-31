import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { findEvents, groupDates, joinFeeds, timeText, type Listed } from "./events.ts";
import { readHub, type CampusEvent } from "./read.ts";

const BUILDINGS = [{ id: "ICT", name: "Information and Communications Technology" }, { id: "MTH", name: "Mathison Hall" }];
/** ms of a Calgary time in December 2026. */
const at = (day: number, h = 0, m = 0) => Date.UTC(2026, 11, day, h + 6, m);
const NOW = at(11, 14);
const ev = (title: string, start: number, end: number, more: Partial<CampusEvent> = {}): CampusEvent => ({ title, host: "Club", start, end, place: "", url: "", tags: [], ...more });
const join = (feeds: Record<string, CampusEvent[]>) => joinFeeds(Object.fromEntries(Object.entries(feeds).map(([k, events]) => [k, { at: NOW, events }])), BUILDINGS, NOW);
const titles = (l: Listed[]) => l.map((e) => e.title);

test("one event in two calendars is listed once, with the exact place and a link from either", () => {
  const got = join({
    portal: [ev("SUE: Den Night", at(12, 17), at(12, 19), { place: "Mathison Hall", url: "https://p.ca" })],
    sue: [ev("Den Night", at(12, 17), at(12, 20), { place: "MTH 145" })],
  });
  assert.equal(got.length, 1);
  assert.deepEqual([got[0].place, got[0].url, got[0].feed], ["MTH 145", "https://p.ca", "sue"]);
});

test("events at the same time stay apart by name, by place, and within one calendar", () => {
  const a = [at(12, 17), at(12, 19)] as const;
  assert.equal(join({ portal: [ev("Resume Workshop", ...a)], cus: [ev("Networking Workshop", ...a)] }).length, 2);
  assert.equal(join({ portal: [ev("General Meeting", ...a, { place: "ICT 122" })], cus: [ev("General Meeting", ...a, { place: "MTH 145" })] }).length, 2);
  assert.equal(join({ maker: [ev("Laser Cutting", ...a), ev("Laser Cutting", ...a)] }).length, 2);
});

test("events over are dropped, one ending now too; a feed missing is fine", () => {
  assert.deepEqual(titles(join({ portal: [ev("Over", at(11, 9), at(11, 10)), ev("Just over", at(11, 13), NOW), ev("On", at(11, 13), at(11, 15))] })), ["On"]);
  assert.deepEqual(joinFeeds({}, BUILDINGS, NOW), []);
});

test("a repeating event is one row at its next date, the rest under it", () => {
  const [e, ...rest] = groupDates(join({ maker: [ev("3D Printing", at(14, 10), at(14, 11)), ev("3D Printing", at(12, 10), at(12, 11)), ev("3D Printing", at(13, 10), at(13, 11))] }));
  assert.equal(rest.length, 0);
  assert.deepEqual([e.start, e.later.map((x) => x.start)], [at(12, 10), [at(13, 10), at(14, 10)]]);
});

test("dates of a repeat that all end with the last one end on their own day; a long event stays long", () => {
  const end = at(18, 18);
  const got = join({ portal: [ev("Choir", at(4, 17), end), ev("Choir", at(11, 13), end), ev("Choir", at(18, 17), end), ev("Card drive", at(8, 8), end)] });
  assert.deepEqual(got.map((e) => [e.title, e.start, e.end]), [["Card drive", at(8, 8), end], ["Choir", at(11, 13), at(11, 18)], ["Choir", at(18, 17), end]]);
});

const ALL = join({
  portal: [
    ev("Prayer and Pizza", at(11, 18), at(11, 19), { host: "Muslim Students Association", place: "ICT 122" }),
    ev("Winter Fair", at(11, 12), at(11, 17), { host: "Arts Collective", place: "Mathison Hall", tags: ["Market"] }),
    ev("Chess Night", at(13, 18), at(13, 19), { host: "Chess Club", place: "Online" }),
  ],
  cus: [ev("Case Competition", at(12, 9), at(12, 17), { host: "Commerce Undergraduate Society" })],
});
const find = (q: string) => findEvents(ALL, q, NOW);

test("search: events lists all, on now first; then by day, club, place, category and the feed's own words", () => {
  assert.deepEqual(titles(find("events").hits), ["Winter Fair", "Prayer and Pizza", "Case Competition", "Chess Night"]);
  assert.deepEqual(titles(find("what's on now").hits), ["Winter Fair"]);
  assert.deepEqual(titles(find("events today").hits), ["Winter Fair", "Prayer and Pizza"]);
  assert.deepEqual(titles(find("tonight").hits), ["Winter Fair", "Prayer and Pizza"]);
  assert.deepEqual(titles(find("business events").hits), ["Case Competition"]);
  assert.deepEqual(titles(find("ict events").hits), ["Prayer and Pizza"]);
  assert.deepEqual(titles(find("chess").hits), ["Chess Night"]);
  assert.deepEqual(titles(find("market").hits), ["Winter Fair"]);
});

test("search: only a query about events puts them first, and a short or plain one adds none", () => {
  assert.equal(find("events").asked, true);
  assert.equal(find("chess").asked, false);
  for (const q of ["", "ma", "the", "elevator"]) assert.deepEqual(find(q).hits, [], q);
});

const SHOWS = join({
  portal: [ev("Pancakes – Free", at(11, 16), at(11, 17)), ev("Freestyle Dance", at(12, 16), at(12, 17)), ev("Bake Sale", at(11, 16), at(11, 17))],
  arts: [
    ev("Wind Ensemble", at(11, 13), at(11, 13), { missing: "end", price: "Free" }),
    ev("Noon Recital", at(11, 12), at(11, 12), { missing: "end", price: "Free" }),
    ev("A Play", at(11), at(12), { missing: "time", price: "$25/$20" }),
    ev("Jazz Combos", at(13, 19), at(13, 19), { missing: "end", price: "Free" }),
    ev("Chorus", at(13, 20), at(13, 20), { missing: "end", price: "" }),
  ],
});

test("search: free finds what is priced free or says so in its title, alone or with other words", () => {
  const find = (q: string) => findEvents(SHOWS, q, NOW);
  for (const q of ["free", "free events", "Free events on campus"]) assert.deepEqual([titles(find(q).hits), find(q).asked], [["Wind Ensemble", "Pancakes – Free", "Jazz Combos"], true], q);
  assert.deepEqual(titles(find("free today").hits), ["Wind Ensemble", "Pancakes – Free"]);
  assert.deepEqual([titles(find("free jazz").hits), find("free jazz").asked], [["Jazz Combos"], false]);
  assert.deepEqual([find("free rooms").hits, find("free rooms").asked], [[], false]);
});

test("search: free food, pizza and stuff find the events that state it, a few on top, all when asked for", () => {
  const now = Date.UTC(2027, 0, 3, 15), all = joinFeeds({
    portal: { at: now, events: readHub(readFileSync(new URL("hub.fixture.json", import.meta.url), "utf8"), "A club") },
    su: { at: now, events: [ev("Free Pizza Friday", now + 9e6, now + 9e7), ev("Pizza Making", now + 9e6, now + 9e7)] },
  }, BUILDINGS, now), find = (q: string) => findEvents(all, q, now);
  const food = ["Sunday Worship Service", "GeoGuessr Night!", "Oral Hygiene Kit Packing Night"];
  assert.deepEqual([titles(find("free food").hits), find("free food").top, find("free food").asked], [food, true, false]);
  assert.equal(find("free food").hits[0].later.length, 2, "its weeks are one row");
  assert.deepEqual([titles(find("free pizza").hits), find("free pizza").more], [["Sunday Worship Service", "Free Pizza Friday", "GeoGuessr Night!"], 1]);
  assert.deepEqual([titles(find("free pizza events").hits).length, find("free pizza events").more], [4, 0]);
  assert.deepEqual(titles(find("free stuff").hits), ["Islam Awareness Week", "Oral Hygiene Kit Packing Night"]);
  assert.deepEqual([titles(find("free food today").hits), find("free food today").asked], [["Sunday Worship Service"], false]);
  assert.deepEqual(findEvents(all, "free food today", now - 864e5), { hits: [], more: 0, asked: false, top: false }, "none today: the Food Bank stays, with no word on events");
  assert.deepEqual(titles(find("free food geography").hits), ["GeoGuessr Night!"]);
  assert.deepEqual([titles(find("free events").hits), titles(find("free").hits)], [["Free Pizza Friday"], ["Free Pizza Friday"]], "free food is not free entry");
  assert.deepEqual(find("free food bank"), { hits: [], more: 0, asked: false, top: false });
});

test("a show with no end given stays listed for 2 hours; one with no time given is there all day but never on now", () => {
  assert.deepEqual(titles(findEvents(SHOWS, "events now", NOW).hits), ["Wind Ensemble"]);
  assert.deepEqual(titles(findEvents(SHOWS, "events today", NOW).hits), ["Wind Ensemble", "A Play", "Pancakes – Free", "Bake Sale"]);
});

test("search: a club's letters find it, letters scattered over a title do not", () => {
  const l = join({ portal: [ev("Martial Arts | Training Hall", at(12, 9), at(12, 10), { host: "Women in Computer Science" })] });
  assert.equal(findEvents(l, "compsci", NOW).hits.length, 1);
  assert.equal(findEvents(l, "math", NOW).hits.length, 0);
});

test("search: rows held back are counted, never dropped in silence", () => {
  const many = join({ portal: Array.from({ length: 60 }, (_, i) => ev(`Talk number ${i}`, at(12, 9, i), at(12, 11))) });
  const few = findEvents(many, "talk", NOW), all = findEvents(many, "talk events", NOW);
  assert.deepEqual([few.hits.length + few.more, all.hits.length + all.more], [60, 60]);
  assert.ok(all.hits.length > few.hits.length);
  assert.equal(all.more, 0, "asked for by a word, all of them are listed");
  assert.ok(findEvents(many, "events", NOW).more > 0, "all events are for the Events card");
});

test("times in words, on Calgary's clock", () => {
  const t = (start: number, end: number, more: Partial<CampusEvent> = {}) => timeText(ev("x", start, end, more), NOW);
  assert.equal(t(at(11, 13), at(11, 17)), "On now until 17:00");
  assert.equal(t(at(11, 17), at(11, 18)), "Today 17:00–18:00");
  assert.equal(t(at(12, 17), at(12, 17)), "Tomorrow 17:00");
  assert.equal(t(at(13, 22), at(14, 1)), "Sun, Dec 13 22:00–01:00");
  assert.equal(t(at(13, 9), at(15, 17)), "Sun, Dec 13 09:00 to Tue, Dec 15 17:00");
  assert.equal(t(at(8, 8), at(18, 16)), "Until Fri, Dec 18 16:00");
  assert.equal(t(at(11), at(12), { allDay: true }), "Today, all day");
  assert.equal(t(at(10), at(14), { allDay: true }), "On now, last day Sun, Dec 13");
  assert.equal(t(at(13), at(15), { allDay: true }), "Sun, Dec 13 to Mon, Dec 14");
  assert.equal(t(at(52, 9), at(52, 10)), "Thu, Jan 21, 2027 09:00–10:00");
  assert.equal(t(at(11, 13), at(11, 13), { missing: "end" }), "Started 13:00, end not given");
  assert.equal(t(at(11, 19), at(11, 19), { missing: "end" }), "Today 19:00");
  assert.equal(t(at(11), at(12), { missing: "time" }), "Today, time not given");
  assert.equal(t(at(12), at(13), { missing: "time" }), "Tomorrow, time not given");
});
