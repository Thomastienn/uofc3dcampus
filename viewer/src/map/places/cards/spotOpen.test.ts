import assert from "node:assert/strict";
import { test } from "node:test";
import { ui, type PoiRef } from "../../../ui/store.ts";
import { cutAway, spotOpen } from "./spotOpen.ts";

const cafe: PoiRef = { kind: "cafe", name: "Tim Hortons", sub: "Café · MH floor 02 · 86 m", x: 0, z: 0, floorId: "MH/F02", placeId: "tims" };
const hours = (own: string) => ui.set({
  facts: { buildings: { MH: { hours: [{ place: "MH", door: null, regular: "M-F 0600-2200", weekend: "Sat/Sun 0600-2200" }] } } } as never,
  osm: { places: { tims: { osm: "n1", edited: "2026-09-18", tags: { opening_hours: own } } }, washrooms: {}, buildings: {} } as never,
});
const at = (h: string) => spotOpen(cafe, new Date(`2026-07-13T${h}:00-06:00`)); // a Monday

test("a place's own mapped hours close it in a building still open", () => {
  hours("Mo-Th 07:00-19:00; Fr 07:00-15:00; Su off; PH off");
  assert.equal(at("13:00").state, "open");
  assert.equal(at("13:00").until?.toISOString(), "2026-07-14T01:00:00.000Z");
  assert.equal(at("20:30").state, "closed");
  assert.equal(at("23:00").until?.toISOString(), "2026-07-14T13:00:00.000Z"); // its own 07:00, not the building's 06:00
  hours("Mo-Su 07:00-23:30");
  assert.deepEqual([at("23:00").state, at("23:00").building], ["closed", true]);
});

test("hours past midnight are not guessed at", () => {
  hours("Mo-Su 10:00-02:30");
  assert.deepEqual([at("13:00").state, at("13:00").building], ["open", true]); // the building's
});

test("the distance leaves a row's line for its end, wherever search put it", () => {
  assert.deepEqual(cutAway("Café · MH floor 02 · 86 m"), { sub: "Café · MH floor 02", away: "86 m" });
  assert.deepEqual(cutAway("Women's washroom · 22 m · ICT · Floor 01"), { sub: "Women's washroom · ICT · Floor 01", away: "22 m" });
  assert.deepEqual(cutAway("Floor 01"), { sub: "Floor 01" });
  assert.deepEqual(cutAway("181 m"), { sub: "", away: "181 m" }); // a car park with nothing else said
});
