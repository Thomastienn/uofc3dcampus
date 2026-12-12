import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { dayKind, fullness, kindsSay, lotName, lotOf, lotSources, lotSpot, publicKinds, hourSay, ratesRow, withLots, type Lot, type LotKind, type Parking } from "./parking.ts";
import { lotRef } from "./poi.ts";

const kind = (id: string, pub: LotKind["public"], rate: string | null = null): LotKind => ({ id, label: id, detail: id, public: pub, rate });
const lot = (name: string, kinds: LotKind[], more: Partial<Lot> = {}): Lot => ({ name, label: null, x: 0, z: 0, kinds, stalls: null, attrs: null, osm: [], ...more });
const doc = (lots: Lot[]): Parking => ({ formatVersion: 1, checked: "2026-12-10", osmRead: "2026-12-11", ratesYear: "2026/2027", sources: { find: "", rates: "" }, credits: [], publicAfter: 15.5, payment: [], lots });

test("a visitor may use hourly and flat lots always, a reserved lot only late on a weekday or on a weekend", () => {
  const l = lot("Lot 21", [kind("someHourly", "always"), kind("later", "later"), kind("annual", "no")]);
  const ids = (day: number, min: number) => publicKinds(l, day, min, 15.5).map((k) => k.id);
  assert.deepEqual(ids(3, 10 * 60), ["someHourly"]); // Wednesday 10:00
  assert.deepEqual(ids(3, 15 * 60 + 29), ["someHourly"]);
  assert.deepEqual(ids(3, 15 * 60 + 30), ["someHourly", "later"]);
  assert.deepEqual(ids(6, 8 * 60), ["someHourly", "later"]); // Saturday
  assert.deepEqual(ids(0, 8 * 60), ["someHourly", "later"]); // Sunday
  assert.deepEqual(publicKinds(lot("Lot 2", [kind("annual", "no")]), 6, 600, 15.5), []);
});

test("a lot says its kinds, else the map layer's word; the hour reserved lots open is said as signs print it", () => {
  assert.equal(kindsSay(lot("a", [kind("Hourly", "always"), kind("Motorcycle permit", "no")])), "Hourly, Motorcycle permit");
  assert.equal(kindsSay(lot("a", [], { attrs: { DETAILS: "Reserved" } })), "Reserved");
  assert.equal(kindsSay(lot("a", [kind("x", "no")], { attrs: { DETAILS: "Reserved" } }), []), ""); // none of the kinds asked for: not the layer's word
  assert.equal(lotSpot(lot("a", [])).sub, "Parking");
  assert.equal(lotName(lot("NOR", [], { label: "North Oval" })), "North Oval (NOR)");
  assert.deepEqual([15.5, 15, 9, 12, 0].map(hourSay), ["3:30 p.m.", "3 p.m.", "9 a.m.", "12 p.m.", "12 a.m."]);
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
  const p: Parking = JSON.parse(readFileSync(new URL("../../../../data/parking.json", import.meta.url), "utf8"));
  const of = (name: string) => lotSources(p.lots.find((l) => l.name === name)!, p);
  for (const l of p.lots) {
    const rows = lotSources(l, p), what = (w: string) => rows.find((r) => r.what === w)?.kind;
    assert.equal(new Set(rows.map((r) => r.what)).size, rows.length, l.name);
    assert.equal(what("Who may park, and rates"), l.kinds.length ? "fact" : "unknown", l.name);
    assert.equal(what("Number of spaces"), !l.stalls ? "unknown" : l.stalls.basis === "estimate" ? "guess" : "fact", l.name);
  }
  assert.match(of("Lot 58").find((r) => r.what.startsWith("Name"))!.source, /Geospatial/);
  assert.equal(ratesRow(p)!.url, p.sources.rates);
});

test("a lot's fullness is the cars seen over its spaces, in words a driver reads at a glance", () => {
  const seen = (cars: number, n: number) => fullness(lot("a", [], { seen: { cars }, stalls: { n, basis: "estimate" } }));
  assert.deepEqual(seen(95, 100), { share: 0.95, say: "Full" });
  assert.deepEqual([seen(120, 100)!.share, seen(70, 100)!.say, seen(40, 100)!.say, seen(39, 100)!.say], [1, "Mostly full", "Some room", "Plenty of room"]);
  assert.equal(fullness(lot("a", [], { seen: { cars: 9 } })), null); // a parkade: no space count to measure against
  assert.equal(fullness(lot("a", [], { stalls: { n: 9, basis: "osm" } })), null);
  assert.deepEqual(fullness(lot("a", [], { seen: { cars: 90 }, stalls: { n: 100, basis: "osm" } }), 5), { share: 0.05, say: "Plenty of room" }); // another photo's count
});

test("a date's kind of day: classes, exams, spring and summer term, weekends and the closure between terms", () => {
  const terms = [
    { name: "Summer 2026", start: "2026-06-29", end: "2026-08-23", classes: ["2026-06-29", "2026-08-12"] as [string, string] },
    { name: "Fall 2026", start: "2026-08-24", end: "2026-12-24", classes: ["2026-09-01", "2026-12-04"] as [string, string] },
    { name: "Winter 2027", start: "2027-01-04", end: "2027-04-30", classes: ["2027-01-11", "2027-04-13"] as [string, string] },
  ];
  assert.equal(dayKind(terms, "2026-09-16", 3), "term");
  assert.equal(dayKind(terms, "2027-02-03", 3), "term"); // winter classes: no photo of one, but a class day
  assert.equal(dayKind(terms, "2026-12-10", 4), "exams");
  assert.equal(dayKind(terms, "2026-08-26", 3), "exams"); // block week
  assert.equal(dayKind(terms, "2026-07-15", 3), "summer");
  assert.equal(dayKind(terms, "2026-09-19", 6), "off");
  assert.equal(dayKind(terms, "2026-12-29", 2), "off"); // winter closure
  assert.equal(dayKind(terms, "2027-05-04", 2), null);
  assert.equal(dayKind([], "2026-09-16", 3), null);
});
