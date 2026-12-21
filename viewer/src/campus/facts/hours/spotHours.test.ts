import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { ui, type PoiRef } from "../../../ui/store.ts";
import type { Facts } from "../facts.ts";
import { PLACES, type Dining, type Schedule } from "./dining.ts";
import { fromCampusIso, type HoursRow } from "./hours.ts";
import { openAt, outletOf, routeClock } from "./spotHours.ts";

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

test("no outlet hours: the building's, unknown when the user is in it already or the spot is outdoors", () => {
  hours(false);
  const { state, building } = openAt(cafe, noon);
  assert.deepEqual([state, building], ["open", true]);
  assert.equal(openAt(cafe, noon, "MSC").state, "unknown");
  assert.equal(openAt({ ...cafe, floorId: undefined }, noon).state, "unknown");
});

test("the clock for what is open is the planned leaving time", () => {
  ui.set({ leaveAt: noon.getTime() });
  assert.equal(routeClock().getTime(), noon.getTime());
});
