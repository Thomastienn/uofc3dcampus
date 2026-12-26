import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { libraryHours } from "../../../libraryhours/live.ts";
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
  assert.deepEqual(at("Mo-Su 09:00-23:00", "21:00"), ["closed", "15T08:00", true], "shut with its building");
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
