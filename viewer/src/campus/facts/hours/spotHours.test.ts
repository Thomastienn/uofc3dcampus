import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { afterEach, test } from "node:test";
import { libraryHours } from "../../../libraryhours/live.ts";
import type { Places } from "../../../map/places/places.ts";
import { ui, type PoiRef } from "../../../ui/store.ts";
import type { Facts } from "../facts.ts";
import { PLACES, type Dining, type Schedule } from "./dining.ts";
import { campusIso, fromCampusIso, type HoursRow } from "./hours.ts";
import { openAt, outletOf, routeClock, wayInHours } from "./spotHours.ts";

const was = ui.get();
afterEach(() => ui.set(was));

const [outlet, [placeId]] = Object.entries(PLACES)[0];
const noon = fromCampusIso("2026-12-14T12:00"); // a Monday
const cafe: PoiRef = { kind: "cafe", name: "A cafe", sub: "", x: 0, z: 0, floorId: "MSC/2", placeId };
/** The building is open 8 to 20 every day; the outlet, when given, only until 11. */
function hours(own: boolean) {
  const row: HoursRow = { place: "MSC", door: null, regular: "M-F 0800-2000", weekend: "Sat/Sun 0800-2000" };
  const standard: Schedule = { id: "s", name: "Standard", type: "standard", meal_periods: [{ meal_period: "", opening_hours: "Mo-Su 08:00-11:00" }] };
  ui.set({ facts: { buildings: { MSC: { hours: [row] } } } as unknown as Facts,
    dining: own ? { outlets: [{ location: { commerceAttributes: { url_key: outlet }, aemAttributes: { hoursOfOperation: { schedule: [standard] } } } }] } as unknown as Dining : null });
}

test("a walk goes by the main entrance's hours where the list has them, whatever other doors have", () => {
  const row = (door: string | null, regular: string): HoursRow => ({ place: "PP", door, regular, weekend: "Sat/Sun Secured" });
  const [deliveries, main, whole] = [row("Deliveries", "M-F 0700-1600"), row("Main Entrance", "Tu- 0730-1615"), row(null, "M-F 0600-2200")];
  ui.set({ facts: { buildings: { PP: { hours: [deliveries, main] }, PF: { hours: [whole, deliveries] } } } as unknown as Facts });
  assert.deepEqual([wayInHours("PP"), wayInHours("PF"), wayInHours("ZZ")], [[main], [whole, deliveries], undefined]);
});

test("a spot's outlet: by its place id, none for another place", () => {
  hours(true);
  assert.ok(outletOf(cafe));
  assert.equal(outletOf({ ...cafe, placeId: "no such place" }), undefined);
});

test("an outlet's own hours win over its building's", () => {
  hours(true);
  const { state, building } = openAt(cafe, noon);
  assert.deepEqual([state, building], ["closed", undefined]);
});

test("a day the outlet's schedule leaves out goes by the hours the place's own page prints", () => {
  hours(true);
  const [{ location }] = ui.get().dining!.outlets, [standard] = location.aemAttributes.hoursOfOperation.schedule;
  location.aemAttributes.hoursOfOperation.schedule = [{ ...standard, meal_periods: [{ meal_period: "", opening_hours: "Tu-Su 08:00-11:00" }] }];
  const { state, until, page } = openAt({ ...cafe, service: { hours: "Mo-Fr 10:00-15:00" } } as PoiRef, noon);
  assert.deepEqual([state, campusIso(until!), page], ["open", "2026-12-14T15:00", true]);
});

test("a place in a building closed by a dated exception is closed, whatever its own regular hours say", () => {
  const morning = fromCampusIso("2026-12-14T09:00");
  hours(true);
  assert.equal(openAt(cafe, morning).state, "open");
  const facts = ui.get().facts!, [row] = facts.buildings.MSC!.hours!;
  ui.set({ facts: { ...facts, buildings: { MSC: { hours: [{ ...row, dates: { "2026-12-14": "secured" } }] } } } });
  for (const inside of [undefined, "MSC"]) assert.deepEqual([openAt(cafe, morning, inside).state, openAt(cafe, morning, inside).building], ["closed", true]);
  ui.set({ dining: null, osm: { places: { [placeId]: { osm: "n1", edited: "2026-09-18", tags: { opening_hours: "24/7" } } }, washrooms: {}, buildings: {} } as never });
  for (const inside of [undefined, "MSC"]) assert.equal(openAt(cafe, morning, inside).state, "closed");
  assert.equal(openAt(cafe, fromCampusIso("2026-12-15T09:00")).state, "open");
  ui.set({ osm: { places: { [placeId]: { osm: "n1", edited: "2026-09-18", tags: { opening_hours: "Mo-Fr 10:00-15:00" } } }, washrooms: {}, buildings: {} } as never });
  assert.equal(campusIso(openAt(cafe, morning).until!), "2026-12-15T10:00", "its own opening, after the closed day");
});

test("no outlet hours: the building's, unknown when the user is in it already or the spot is outdoors", () => {
  hours(false);
  const { state, building } = openAt(cafe, noon);
  assert.deepEqual([state, building], ["open", true]);
  assert.equal(openAt(cafe, noon, "MSC").state, "unknown");
  assert.equal(openAt({ ...cafe, floorId: undefined }, noon).state, "unknown");
});

test("a place's own hours on OpenStreetMap win while its building is open, and end with it", () => {
  const at = (own: string, h: string, inside?: string) => {
    hours(false);
    ui.set({ osm: { places: { [placeId]: { osm: "n1", edited: "2026-09-18", tags: { opening_hours: own } } }, washrooms: {}, buildings: {} } as never, dining: null });
    const { state, until, building, capped } = openAt({ ...cafe, placeId }, fromCampusIso(`2026-12-14T${h}`), inside);
    return [state, until && campusIso(until).slice(8, 16), capped ? "capped" : !!building];
  };
  assert.deepEqual(at("Mo-Fr 09:00-15:00", "12:00"), ["open", "14T15:00", false]);
  assert.deepEqual(at("Mo-Fr 09:00-15:00", "16:00"), ["closed", "15T09:00", false]);
  assert.deepEqual(at("Mo-Su 09:00-23:00", "12:00"), ["open", "14T20:00", "capped"], "until the building closes");
  assert.deepEqual(at("Mo-Su 09:00-23:00", "21:00"), ["closed", "15T09:00", true], "shut with its building, open again by its own hours");
  assert.deepEqual(at("Mo-Fr 11:00-15:00", "21:00"), ["closed", "15T11:00", false], "not when its building opens");
  assert.deepEqual(at("Mo-Fr 06:00-15:00", "05:00"), ["closed", "14T08:00", "capped"], "not before its building opens");
  assert.deepEqual(at("Mo-Fr 09:00-15:00", "16:00", "MSC"), ["closed", "15T09:00", false], "inside the building already");
  assert.deepEqual(at("sunrise-sunset", "12:00"), ["open", "14T20:00", true], "not understood: the building's");
});

test("the clock for what is open is the planned leaving time", () => {
  ui.set({ leaveAt: noon.getTime() });
  assert.equal(routeClock().getTime(), noon.getTime());
});

test("a spot in TFDL goes by the library's own hours once they are in, not the printed ones", async (t) => {
  const printed: HoursRow = { place: "TFDL", door: null, regular: "M-F 0700-2000", weekend: "Sat/Sun 1000-2000" }, desk: PoiRef = { kind: "study", name: "Chairs", sub: "", x: 0, z: 0, floorId: "TFDL/F03" };
  ui.set({ facts: { buildings: { TFDL: { hours: [printed] } } } as unknown as Facts });
  const night = fromCampusIso("2026-12-14T21:30");
  assert.equal(openAt(desk, night).state, "closed");
  Object.assign(globalThis, { document: { hidden: false, addEventListener() {}, removeEventListener() {} }, window: globalThis });
  t.mock.method(globalThis, "fetch", async () => Response.json({ at: noon.getTime(), units: [{ lid: 2624, name: "TFDL Building Hours", days: [{ date: "2026-12-14", status: "open", hours: [{ from: "7am", to: "12am" }], rendered: "7am - 12am" }] }] }));
  await new Promise<void>((done) => { const stop = libraryHours.subscribe(() => (setTimeout(() => stop()), done())); });
  const o = openAt(desk, night);
  assert.deepEqual([o.state, campusIso(o.until!).slice(5, 16), o.building, o.live?.name], ["open", "12-15T00:00", true, "TFDL Building Hours"]);
});

test("a place goes by the hours its own page prints, before its building's, and is closed when the building is", () => {
  hours(false);
  const { service, name } = (JSON.parse(readFileSync(new URL("../../../../../data/places.json", import.meta.url), "utf8")) as Places).places.find((p) => p.id === "campus-food-bank-mh")!;
  const bank: PoiRef = { kind: "service", name, sub: "", x: 0, z: 0, floorId: "MSC/2", placeId: "campus-food-bank-mh", service: { ...service!, hours: "Mo,Tu,Th,Fr 10:00-16:00; We 10:00-18:00; Sa 10:00-14:00" } };
  const at = (t: string) => { const s = openAt(bank, fromCampusIso(t)); return [s.state, s.until && campusIso(s.until), !!s.page]; };
  assert.deepEqual(at("2026-12-14T12:00"), ["open", "2026-12-14T16:00", true]);
  assert.deepEqual(at("2026-12-16T17:00"), ["open", "2026-12-16T18:00", true], "Wednesdays are longer");
  assert.deepEqual(at("2026-12-14T17:00"), ["closed", "2026-12-15T10:00", true], "while its building is still open");
  assert.deepEqual(at("2026-12-19T21:00"), ["closed", "2026-12-21T10:00", true], "its building opens on Sunday, the page names no Sunday");
  assert.equal(at("2026-12-20T12:00")[2], false, "the page does not name Sunday: only the building's hours are known");
  assert.ok(service!.hours, "the data has hours");
});
