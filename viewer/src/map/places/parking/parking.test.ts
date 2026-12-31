import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import type { AcademicDates } from "../../../campus/facts/hours/academic.ts";
import { fromCampusIso } from "../../../campus/facts/hours/hours.ts";
import { brief, dayKind, fullness, kindsSay, laterOpen, likelyFull, lotName, lotOf, lotSources, lotSpot, permitLines, priceLines, publicKinds, hourSay, in24, ratesRow, withLots, type Lot, type LotKind, type Parking } from "./parking.ts";
import { lotRef } from "../poi.ts";

const kind = (id: string, pub: LotKind["public"], rate: string | null = null): LotKind => ({ id, label: id, detail: id, public: pub, rate });
const lot = (name: string, kinds: LotKind[], more: Partial<Lot> = {}): Lot => ({ name, label: null, x: 0, z: 0, kinds, stalls: null, attrs: null, osm: [], ...more });
const doc = (lots: Lot[]): Parking => ({ formatVersion: 1, checked: "2026-12-10", osmRead: "2026-12-11", ratesYear: "2026/2027", sources: { find: "", rates: "" }, credits: [], publicAfter: 15.5, payment: [], lots });

const dates: AcademicDates = {
  formatVersion: 1, source: "", fetched: "2026-12-18", credits: [{ what: "", source: "Registrar", url: "" }], covers: ["2026-08-24", "2027-08-22"],
  closures: [{ from: "2026-12-25", to: "2026-12-31", name: "Holiday observance" }, { from: "2027-02-15", name: "Family Day" }], breaks: [{ from: "2027-02-14", to: "2027-02-20", name: "Term Break" }], terms: [],
};

test("a visitor may use hourly and flat lots always, a reserved lot only late on a weekday or on a weekend or holiday", () => {
  const l = lot("Lot 21", [kind("someHourly", "always"), kind("later", "later"), kind("annual", "no")]);
  const ids = (at: string, a: AcademicDates | null = dates) => publicKinds(l, laterOpen(a, fromCampusIso(at), 15.5)).map((k) => k.id);
  assert.deepEqual(ids("2027-02-03T10:00"), ["someHourly"]); // a Wednesday
  assert.deepEqual(ids("2027-02-03T15:29"), ["someHourly"]);
  assert.deepEqual(ids("2027-02-03T15:30"), ["someHourly", "later"]);
  assert.deepEqual(ids("2027-02-06T08:00"), ["someHourly", "later"]); // Saturday
  assert.deepEqual(ids("2027-02-07T08:00"), ["someHourly", "later"]); // Sunday
  assert.deepEqual(ids("2027-02-15T08:00"), ["someHourly", "later"]); // Family Day, a Monday
  assert.deepEqual(ids("2027-02-16T08:00"), ["someHourly"]); // a term break is no holiday
  assert.deepEqual(ids("2027-02-15T08:00", null), ["someHourly"]); // holidays not known: its week day
  assert.deepEqual(publicKinds(lot("Lot 2", [kind("annual", "no")]), true), []);
});

test("a lot says its kinds, else the map layer's word; the hour reserved lots open and the pages' printed times are on one clock", () => {
  assert.equal(kindsSay(lot("a", [kind("Hourly", "always"), kind("Motorcycle permit", "no")])), "Hourly, Motorcycle permit");
  assert.equal(kindsSay(lot("a", [], { attrs: { DETAILS: "Reserved" } })), "Reserved");
  assert.equal(kindsSay(lot("a", [kind("x", "no")], { attrs: { DETAILS: "Reserved" } }), []), ""); // none of the kinds asked for: not the layer's word
  assert.equal(lotSpot(lot("a", [])).sub, "Parking");
  assert.equal(lotName(lot("NOR", [], { label: "North Oval" })), "North Oval (NOR)");
  assert.deepEqual([15.5, 15, 9, 12, 0].map(hourSay), ["15:30", "15:00", "09:00", "12:00", "00:00"]);
  assert.equal(in24("Public after 3 p.m., $9 (after 6:05 p.m.), 12 p.m. to 12 a.m., 9 a.m."), "Public after 15:00, $9 (after 18:05), 12:00 to 00:00, 09:00");
});

test("a way to park is its price where anyone may use it, else its name", () => {
  const of = (label: string, pub: LotKind["public"], rate: string | null) => brief({ ...kind("k", pub, rate), label });
  assert.equal(of("Hourly", "always", "$5.50 an hour, $24 a day at most"), "$5.50 an hour");
  assert.equal(of("Public after 3 p.m.", "later", "$10.50 an entry after 3:30 p.m."), "$10.50 an entry after 3:30 p.m.");
  assert.equal(of("Some hourly stalls", "always", "Hourly lots are $5.50 an hour"), "Some hourly stalls"); // not this lot's own price
  assert.equal(of("Annual permit", "no", "$130 + GST a month"), "Annual permit");
  assert.equal(of("Daily", "always", "$10.50 a day; $6.50 a day after 5 p.m. and on weekends"), "$6.50 to $10.50 a day");
  assert.equal(of("Entry", "always", "$14 an entry; $9 an entry in the evening (after 6 p.m.)"), "$9 to $14 an entry");
});

test("a lot picked by its price says the most a day costs, from when a price holds, that only some stalls have it, and that none is listed", () => {
  const lines = (...of: Parameters<typeof kind>) => { const { price, note, most } = priceLines(kind(...of)); return [price, note, most]; };
  assert.deepEqual(lines("Hourly", "always", "$5.50 an hour, $24 a day at most"), ["$5.50 an hour", undefined, "$24 a day at most"]);
  assert.deepEqual(lines("Public after 15:00", "later", "$10.50 an entry after 15:30"), ["$10.50 an entry", "after 15:30", undefined]);
  assert.deepEqual(lines("Daily", "always", "$10.50 a day; $6.50 a day after 17:00"), ["$6.50 to $10.50 a day", undefined, undefined]);
  assert.deepEqual(lines("Flat rate", "always"), ["Flat rate", "price not listed", undefined]);
  assert.deepEqual(lines("Annual permit", "no", "$130 + GST a month"), ["Annual permit", undefined, undefined]);
  assert.deepEqual(lines("someHourly", "always", "$6.50 an hour, $26 a day at most"), ["$6.50 an hour", "some stalls", "$26 a day at most"]);
  assert.deepEqual(lines("someHourly", "always", "Hourly lots are $5.50 an hour, $24 a day at most"), ["someHourly", "Hourly lots: $5.50 an hour", undefined]);
});

test("someone with a permit sees what the first costs, then which a lot takes", () => {
  const annual = kind("Annual permit", "no", "$130 + GST a month"), residence = kind("Residence permit", "no", "$520 + GST a semester");
  assert.deepEqual(permitLines([annual]), { price: "$130 + GST a month", note: "Annual permit" });
  assert.deepEqual(permitLines([annual, residence]), { price: "$130 + GST a month", note: "Annual permit, or residence" });
  assert.deepEqual(permitLines([kind("Semester permit", "no", "$520 + GST a semester (student permit)")]), { price: "$520 + GST a semester", note: "Student semester permit" });
  assert.deepEqual(permitLines([{ ...annual, rate: null }, residence]), { price: "Annual permit, or residence" });
});

test("the university's lots replace OSM's markers for them, not a lot of the same name on another campus", () => {
  const osm = (name: string) => [{ tags: { name } }];
  const p = doc([lot("Lot 5", [kind("Hourly", "always")], { x: 100, z: 50, osm: osm("University of Calgary Lot 5") }),
    lot("Lot 56", [], { x: -900, z: 300, osm: osm("University Of Calgary Lot 56") }), lot("NOR", [], { x: 10, z: 10, label: "North Oval" })]);
  const marks = [{ x: 110, z: 60, name: "Lot 5" }, { x: 3000, z: 2000, name: "Lot 5" }, { x: -905, z: 310, name: "University Of Calgary Lot 56" }, { x: 500, z: 0, name: "Lot 8" }];
  const out = withLots(marks, p);
  assert.deepEqual(out.map((m) => [m.name, m.x]), [["Lot 5", 3000], ["Lot 8", 500], ["Lot 5", 100], ["Lot 56", -900], ["North Oval (NOR)", 10]]);
  assert.equal(withLots(marks, null), marks);
  // a marker is the same map place as the lot's own spot, so a tap on the map finds the lot's facts
  const refs = out.map(lotRef);
  assert.deepEqual(refs[2], lotSpot(p.lots[0]));
  assert.equal(refs[2].sub, "Parking · Hourly");
  assert.equal(lotOf(p, refs[2]), p.lots[0]);
  assert.equal(lotOf(p, refs[0]), undefined); // the Foothills "Lot 5"
  assert.equal(lotOf(null, refs[2]), undefined);
});

test("a lot's sources: each thing on its card once, a count from area is a guess, and what the pages or the map leave out is unknown", () => {
  const p: Parking = JSON.parse(readFileSync(new URL("../../../../../data/parking.json", import.meta.url), "utf8"));
  const guessed = p.lots.find((l) => l.expect && l.expectRange?.summer && l.expectRange.off)!;
  assert.ok(lotSources(guessed, p, dates).some((r) => r.source === "Registrar") && !lotSources(guessed, p, null).some((r) => r.source === "Registrar"));
  for (const l of p.lots) {
    const rows = lotSources(l, p, dates), what = (w: string) => rows.find((r) => r.what === w)?.kind;
    assert.equal(new Set(rows.map((r) => r.what)).size, rows.length, l.name);
    assert.equal(what("Who may park, and rates"), l.kinds.length ? "fact" : "unknown", l.name);
    assert.equal(what("Number of spaces"), !l.stalls ? "unknown" : l.stalls.basis === "estimate" ? "guess" : "fact", l.name);
  }
  assert.match(lotSources({ ...guessed, osm: [] }, p, dates).find((r) => r.what.startsWith("Name"))!.source, /Geospatial/);
  assert.equal(ratesRow(p)!.url, p.sources.rates);
  // how full: says how far off such guesses were, and nothing of it in a file from before they were tested
  const full = (q: Parking) => lotSources(q.lots.find((l) => l.name === guessed.name)!, q, dates).find((r) => r.what === "How full at midday")!.note!;
  assert.match(full({ ...p, expectMiss: { term: 0.26, summer: 0.08, off: 0.1 } }), /off by 26% of the spaces on a class day, 8% in summer and 10% on a day off\. This lot is likely \d+ to \d+% full on a summer weekday and \d+ to \d+% full on a weekend or holiday: 8 in 10 lots with such a guess were in that range\.$/);
  const plain = { ...p, expectMiss: undefined, lots: p.lots.map((l) => ({ ...l, expectRange: undefined })) };
  assert.match(full(plain), /aerial photos\.$/);
});

test("a lot's fullness is the cars seen over its spaces, in words a driver reads at a glance", () => {
  const seen = (cars: number, n: number) => fullness(lot("a", [], { seen: { cars }, stalls: { n, basis: "estimate" } }));
  assert.deepEqual(seen(95, 100), { share: 0.95, say: "Full", tone: "error" });
  assert.deepEqual([seen(120, 100)!.share, seen(70, 100)!.say, seen(40, 100)!.say, seen(39, 100)!.say], [1, "Mostly full", "Some room", "Plenty of room"]);
  assert.deepEqual([90, 89, 70, 69].map((n) => seen(n, 100)!.tone), ["error", "warning", "warning", "success"]);
  assert.equal(fullness(lot("a", [], { seen: { cars: 9 } })), null); // a parkade: no space count to measure against
  assert.equal(fullness(lot("a", [], { stalls: { n: 9, basis: "osm" } })), null);
  assert.deepEqual(fullness(lot("a", [], { seen: { cars: 90 }, stalls: { n: 100, basis: "osm" } }), 5), { share: 0.05, say: "Plenty of room", tone: "success" }); // another photo's count
  const likely = lot("a", [], { expect: { term: 0.75 } as Lot["expect"], stalls: { n: 80, basis: "osm" } });
  assert.deepEqual([likelyFull(likely, "term"), likelyFull(likely, "off"), likelyFull(likely, null), likelyFull({ ...likely, stalls: null }, "term")], [{ share: 0.75, say: "Mostly full", tone: "warning" }, null, null, null]);
});

test("a date's kind of day: classes, exams, spring and summer term, weekends, holidays and the closure between terms", () => {
  const terms = [
    { name: "Summer 2026", start: "2026-06-29", end: "2026-08-23", classes: ["2026-06-29", "2026-08-12"] as [string, string] },
    { name: "Fall 2026", start: "2026-08-24", end: "2026-12-24", classes: ["2026-09-01", "2026-12-04"] as [string, string] },
    { name: "Winter 2027", start: "2027-01-04", end: "2027-04-30", classes: ["2027-01-11", "2027-04-13"] as [string, string] },
  ];
  const on = (date: string, a: AcademicDates | null = dates) => dayKind(terms, a, fromCampusIso(`${date}T20:00`)); // the next day in UTC
  assert.equal(on("2026-09-16"), "term");
  assert.equal(on("2027-02-03"), "term"); // winter classes: no photo of one, but a class day
  assert.equal(on("2026-12-10"), "exams");
  assert.equal(on("2026-08-26"), "exams"); // block week
  assert.equal(on("2026-07-15"), "summer");
  assert.equal(on("2026-09-19"), "off");
  assert.equal(on("2026-12-29"), "off"); // winter closure
  assert.equal(on("2027-02-15"), "off"); // Family Day
  assert.equal(on("2027-02-16"), "exams"); // a term break
  assert.deepEqual([on("2027-02-15", null), on("2027-02-16", null)], ["term", "term"]); // holidays and breaks not known
  assert.equal(on("2027-05-04"), null);
  assert.equal(dayKind([], dates, fromCampusIso("2026-09-16T12:00")), null);
});
