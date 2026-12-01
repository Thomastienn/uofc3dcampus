import assert from "node:assert/strict";
import { test } from "node:test";
import { allGenderSet, amenityOf, nearest, washroomNote, waterRef, type Amenities } from "./amenities.ts";

test("amenityOf reads the whole query, any case, plural too", () => {
  assert.equal(amenityOf("Toilets"), "washroom");
  assert.equal(amenityOf(" WC "), "washroom");
  assert.equal(amenityOf("restrooms"), "washroom");
  assert.equal(amenityOf("Drinking  water"), "water");
  assert.equal(amenityOf("bottles"), "water");
  assert.equal(amenityOf("microwaves"), "microwave");
  assert.equal(amenityOf("toilet paper"), null);
  assert.equal(amenityOf("AD 100"), null);
  assert.equal(amenityOf(""), null);
});

test("amenityOf finds an amenity from the first 3+ letters", () => {
  assert.equal(amenityOf("toi"), "washroom");
  assert.equal(amenityOf("Wash"), "washroom");
  assert.equal(amenityOf("wat"), "water");
  assert.equal(amenityOf("mic"), "microwave");
  assert.equal(amenityOf("wa"), null);
  assert.equal(amenityOf("to"), null);
});

test("nearest sorts by straight-line distance and caps the list", () => {
  const pts: [number, number][] = [[30, 40], [0, 1], [3, 4], [100, 0]];
  assert.deepEqual(nearest(pts, [0, 0], (p) => p, 3), [[[0, 1], 1], [[3, 4], 5], [[30, 40], 50]]);
  assert.equal(nearest(pts, [0, 0], (p) => p).length, 4);
});

const a: Amenities = {
  formatVersion: 1, credits: [], microwave: [],
  allGender: [{ b: "MSC", room: "188W" }],
  water: [],
};

test("washroomNote says all-gender only when listed, never men's or women's", () => {
  const ag = allGenderSet(a);
  assert.equal(washroomNote(ag, "MSC", "188W"), "All-gender washroom");
  assert.equal(washroomNote(ag, "MSC", "188"), "Washroom · gender not listed");
  assert.equal(washroomNote(allGenderSet(null), "MSC", "188W"), "Washroom · gender not listed");
});

test("waterRef: floor, unconfirmed floor, outdoors", () => {
  const w = { name: "Bottle refill station", floorId: "TFDL/F01", x: 1, z: 2, floorConfirmed: false, source: "ucalgary" };
  assert.deepEqual(waterRef(w, "1"), { kind: "water", name: "Bottle refill station", sub: "Drinking water · TFDL floor 1 (floor not confirmed)", x: 1, z: 2, floorId: "TFDL/F01" });
  assert.equal(waterRef({ ...w, floorConfirmed: true }).sub, "Drinking water · TFDL floor F01");
  const out = waterRef({ ...w, floorId: null });
  assert.equal(out.sub, "Drinking water · outdoors");
  assert.equal(out.floorId, undefined);
});
