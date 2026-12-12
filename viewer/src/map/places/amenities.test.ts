import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";
import { microwaveRef, nearest, pointRef, washroomCredits, washroomNote, washroomNotes, waterRef, type Amenities } from "./amenities.ts";

test("nearest sorts by straight-line distance and caps the list", () => {
  const pts: [number, number][] = [[30, 40], [0, 1], [3, 4], [100, 0]];
  assert.deepEqual(nearest(pts, [0, 0], (p) => p, 3), [[[0, 1], 1], [[3, 4], 5], [[30, 40], 50]]);
  assert.equal(nearest(pts, [0, 0], (p) => p).length, 4);
});

const a: Amenities = {
  formatVersion: 1, credits: [], microwave: [],
  allGender: [{ b: "MSC", room: "188W", source: "guide" }],
  gendered: [{ b: "ES", room: "163W", gender: "men", source: "map" }, { b: "ES", room: "161W", gender: "women" }, { b: "MSC", room: "188W", gender: "men", source: "map" }],
  water: [],
};

test("a washroom's credit is that of the source its note came from", () => {
  const c = washroomCredits(a);
  assert.deepEqual([c.get("MSC 188W"), c.get("ES 163W"), c.get("ES 161W"), c.get("MSC 1")], ["guide", "map", undefined, undefined]);
});

test("every amenity in data/amenities.json names a credit the file has", () => {
  const d = JSON.parse(readFileSync(new URL("../../../../data/amenities.json", import.meta.url), "utf8")) as Amenities;
  const credits = new Set<string | undefined>(d.credits.map((c) => c.what));
  const used = [...d.water.map((w) => waterRef(w).credit), ...d.points!.map((p) => pointRef(p).credit), ...washroomCredits(d).values(),
    microwaveRef({ id: "MSC", name: "MacEwan Student Centre" }, [0, 0], "").credit];
  assert.deepEqual(used.filter((x) => !credits.has(x)), []);
});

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
  assert.deepEqual(waterRef(w, "1"), { kind: "water", name: "Bottle refill station", sub: "Drinking water · TFDL floor 1 (floor not confirmed)", x: 1, z: 2, floorId: "TFDL/F01", credit: "Bottle refill stations" });
  assert.equal(waterRef({ ...w, floorConfirmed: true }).sub, "Drinking water · TFDL floor F01");
  const out = waterRef({ ...w, floorId: null });
  assert.equal(out.sub, "Drinking water · outdoors");
  assert.equal(out.floorId, undefined);
});

test("pointRef: a door names its building, the rest say where in the sub", () => {
  const p = { kind: "door" as const, x: 1, z: 2, oid: 7 };
  assert.deepEqual(pointRef({ ...p, b: "CC", note: "Obstacle" }), { kind: "door", name: "Automatic door (CC)", sub: "Automatic door · CC · Obstacle", x: 1, z: 2, credit: "Automatic doors" });
  assert.equal(pointRef({ ...p, near: "BI" }).name, "Automatic door (near BI)");
  assert.deepEqual(pointRef(p), { kind: "door", name: "Automatic door", sub: "Automatic door · outdoors", x: 1, z: 2, credit: "Automatic doors" });
  assert.deepEqual(pointRef({ ...p, kind: "bench", near: "SA" }), { kind: "bench", name: "Bench", sub: "Bench · near SA", x: 1, z: 2, credit: "Benches" });
  assert.equal(pointRef({ ...p, kind: "bike", b: "ES" }).sub, "Bike rack · ES");
});
