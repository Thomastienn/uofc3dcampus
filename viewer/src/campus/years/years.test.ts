import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import type { Parking, Seen } from "../../map/places/parking/parking.ts";
import { meet } from "../../route/meet/live.ts";
import { reach } from "../../route/reach/live.ts";
import type { Actions } from "../../ui/actions.ts";
import { bind, ui } from "../../ui/store.ts";
import type { Facts } from "../facts/facts.ts";
import { gone, onYear, onYearCars, setYear, undated } from "./past.ts";
import { carCount, carSpots, completedIn, FIRST_YEAR, perYear, photoOf, readYear, stood, tally, yearLine } from "./years.ts";

const data = (f: string) => JSON.parse(readFileSync(new URL(`../../../../data/${f}`, import.meta.url), "utf8"));
const facts: Facts = data("building_info.json"), parking: Parking = data("parking.json");
const names = (data("campus.json").buildings as { id: string; names: string[] }[]).map((b) => ({ id: b.id, name: b.names[0] }));
const in_ = (code: string, year: number) => stood(code, year, facts, names);

test("a building stands from the year it was first completed; one with no date is unknown in every year", () => {
  assert.deepEqual([in_("TFDL", 2010), in_("TFDL", 2011), in_("EEEL", 2010), in_("EEEL", 2012)], [false, true, false, true]);
  assert.deepEqual([in_("CHE", 1965), in_("CHF", 1965), in_("CHF", 1966)], [true, false, true], "each block by its own date");
  assert.deepEqual([in_("HNSC", 1970), in_("HNSC", 2022)], [false, true], "the 1963 block on its site is gone, and is not this building");
  assert.deepEqual([in_("MT", 1971), in_("MT", 1995)], [false, true], "the tower, not its renewal of 2019");
  assert.deepEqual([in_("EDC", 1967), in_("EDT", 1967), in_("EDT", 1968)], [true, false, true]);
  for (const code of ["ENG", "DTC", "TRB", "RU", "ART_X"]) assert.equal(in_(code, 1965), null, code);
  assert.equal(stood("MS", 1965, null, names), null, "nothing is hidden before the facts are in");
  assert.deepEqual([in_("TFKB", 1970), in_("YA", 1970)], [false, null], "a building still going up stood in no past year; a residence is undated");
});

test("a bridge goes with a building it leads to, and else has no known year", () => {
  assert.deepEqual([in_("BR_EDT_SH", 1984), in_("BR_EDT_SH", 1985)], [false, null]);
});

test("the year's line names what was completed, blocks of one building together, and is none for a year without any", () => {
  assert.equal(yearLine(1987, facts, names), "Completed in 1987: Arts Building and Parkade, Heritage Medical Research Building (Foothills campus), MacEwan Student Centre and Olympic Oval.");
  assert.match(yearLine(1966, facts, names)!, /Craigie Hall Blocks F and G/);
  assert.equal(yearLine(2010, facts, names), "Completed in 2010: Taylor Family High Density Library (Spy Hill campus).");
  assert.equal(yearLine(1975, facts, names), undefined);
});

test("each building is counted once, as standing, still to come or undated, and moves over in the year it was completed", () => {
  const [before, then] = [1986, 1987].map((y) => tally(y, facts, names)), built = completedIn(1987, facts, names).length;
  assert.equal(then.stood + then.later + then.undated, names.length);
  assert.ok(built > 0);
  assert.deepEqual(then, { stood: before.stood + built, later: before.later - built, undated: before.undated });
  const bars = perYear(1987, facts, names);
  assert.deepEqual([bars.length, bars.at(-1), bars.reduce((a, b) => a + b)], [1987 - FIRST_YEAR + 1, built, then.stood]);
});

test("a year has its own photo's cars or none: never a nearby year's", () => {
  assert.equal(photoOf(parking, 2010)?.year, "2010");
  for (const y of [1965, 1996, 2009]) assert.equal(photoOf(parking, y), undefined, String(y));
  const seen: Seen = data("parking_seen_years/2010.json");
  assert.equal(carCount(seen), 1577);
  assert.equal(carSpots(seen).length, 3 * 1577);
  assert.deepEqual(carSpots({ fields: ["x", "z", "heading"], lots: { a: { outline: [], cars: [[1, 2, 90]] } } }), [1, 2, -Math.PI / 2]);
});

test("?year= takes a past year only", () => {
  assert.deepEqual(["?year=2010", "?year=1959", "?year=2026", "?year=x", "?date=2010-07-15", ""].map((q) => readYear(q, 2026)), [2010, null, null, null, null, null]);
});

test("a past year hides what was not there, loads its cars when picked, and ends when the user goes on with today's campus", async () => {
  const drew: (number | null)[] = [], asked: string[] = [];
  let heard = 0;
  Object.assign(globalThis, { fetch: async (p: string) => (asked.push(p), { json: async () => data(p) }) });
  onYearCars(async (c) => void drew.push(c && c.length / 3));
  onYear(() => heard++);
  bind({ selectBuilding: () => ui.set({ building: null }) } as unknown as Actions);
  ui.set({ facts, buildings: names });
  assert.equal(gone("TFDL"), false);
  void setYear(2008);
  void setYear(2009);
  await setYear(2010);
  assert.deepEqual([gone("TFDL"), gone("MS"), undated("ENG"), undated("MS"), undated("ART_X")], [true, false, true, false, false]);
  assert.deepEqual(asked, ["/parking.json", "/parking_seen_years/2010.json"], "years passed on the way are not fetched");
  assert.equal(drew.at(-1), 1577);
  assert.ok(heard >= 3);
  await setYear(2009);
  assert.equal(drew.at(-1), 0, "no photo: no cars");
  const tfdl = { id: "TFDL", name: "", floors: [] };
  ui.set({ building: { ...tfdl, id: "MS" } });
  assert.equal(ui.get().year, 2009, "a building of the time keeps the year");
  ui.set({ building: tfdl });
  assert.equal(ui.get().year, null, "one not there yet returns to today");
  assert.equal(drew.at(-1), null);
  await setYear(2010);
  assert.deepEqual([ui.get().building, ui.get().year], [null, 2010], "the slider closes a building it goes back past");
  ui.set({ route: {} as never });
  assert.equal(ui.get().year, null, "routes are today's");
  ui.set({ route: null });
  await setYear(2010);
  reach.open({ b: "MS", bName: "", f: "MS/F02", level: "2", room: "211" });
  assert.equal(ui.get().year, null, "so is the reach map");
  await setYear(2010);
  assert.deepEqual([reach.get().from, ui.get().year], [null, 2010], "the slider closes it");
  meet.start();
  assert.equal(ui.get().year, null, "and Meet in the middle");
  await setYear(2010);
  assert.deepEqual([meet.get().on, ui.get().year], [false, 2010]);
});
