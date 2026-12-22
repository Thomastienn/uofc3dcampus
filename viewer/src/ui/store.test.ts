import assert from "node:assert/strict";
import { test } from "node:test";
import { buildingOf, hitKey, isSpot, spotName, type PoiRef, type RoomRef } from "./store.ts";

const room: RoomRef = { b: "MS", bName: "Mathematical Sciences", f: "MS/2", level: "2", room: "217" };
const cafe: PoiRef = { kind: "cafe", name: "A cafe", sub: "", x: 0, z: 0 };

test("the building a spot is in: a room's, a place's floor before within, none outdoors", () => {
  assert.equal(buildingOf(room), "MS");
  assert.equal(buildingOf({ ...cafe, floorId: "MSC/2", within: "TFDL" }), "MSC");
  assert.equal(buildingOf({ ...cafe, within: "TFDL" }), "TFDL");
  assert.equal(buildingOf(cafe), undefined);
});

test("a hit is a spot or a building, and a spot's name", () => {
  assert.equal(isSpot({ id: "MS", name: "Mathematical Sciences", sub: "" }), false);
  assert.deepEqual([room, cafe].map((s) => [isSpot(s), spotName(s)]), [[true, "MS 217"], [true, "A cafe"]]);
});

test("a building has one key as a hit and as the way in a route ends at; two rooms do not share one", () => {
  const door: PoiRef = { kind: "entrance", name: "Mathematical Sciences", sub: "Way in", x: 5, z: 6, floorId: "MS/F01" };
  assert.equal(hitKey(door), hitKey({ id: "MS", name: "Mathematical Sciences" }));
  assert.notEqual(hitKey(room), hitKey({ ...room, room: "218" }));
  assert.notEqual(hitKey(cafe), hitKey({ ...cafe, x: 1 }));
});
