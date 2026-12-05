import assert from "node:assert/strict";
import { test } from "node:test";
import { nearest, washroomNote, washroomNotes, waterRef, type Amenities } from "./amenities.ts";

test("nearest sorts by straight-line distance and caps the list", () => {
  const pts: [number, number][] = [[30, 40], [0, 1], [3, 4], [100, 0]];
  assert.deepEqual(nearest(pts, [0, 0], (p) => p, 3), [[[0, 1], 1], [[3, 4], 5], [[30, 40], 50]]);
  assert.equal(nearest(pts, [0, 0], (p) => p).length, 4);
});

const a: Amenities = {
  formatVersion: 1, credits: [], microwave: [],
  allGender: [{ b: "MSC", room: "188W" }],
  gendered: [{ b: "ES", room: "163W", gender: "men" }, { b: "ES", room: "161W", gender: "women" }, { b: "MSC", room: "188W", gender: "men" }],
  water: [],
};

test("washroomNote gives only the listed gender, all-gender winning a clash", () => {
  const n = washroomNotes(a);
  assert.equal(washroomNote(n, "MSC", "188W"), "All-gender washroom");
  assert.equal(washroomNote(n, "ES", "163W"), "Men's washroom");
  assert.equal(washroomNote(n, "ES", "161W"), "Women's washroom");
  assert.equal(washroomNote(n, "MSC", "188"), "Washroom · gender not listed");
  assert.equal(washroomNote(washroomNotes(null), "MSC", "188W"), "Washroom · gender not listed");
});

test("waterRef: floor, unconfirmed floor, outdoors", () => {
  const w = { name: "Bottle refill station", floorId: "TFDL/F01", x: 1, z: 2, floorConfirmed: false, source: "ucalgary" };
  assert.deepEqual(waterRef(w, "1"), { kind: "water", name: "Bottle refill station", sub: "Drinking water · TFDL floor 1 (floor not confirmed)", x: 1, z: 2, floorId: "TFDL/F01" });
  assert.equal(waterRef({ ...w, floorConfirmed: true }).sub, "Drinking water · TFDL floor F01");
  const out = waterRef({ ...w, floorId: null });
  assert.equal(out.sub, "Drinking water · outdoors");
  assert.equal(out.floorId, undefined);
});
