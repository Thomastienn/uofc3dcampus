import assert from "node:assert/strict";
import { test } from "node:test";
import { buildingOf, hitKey, isSpot, spotName, still, ui, type PoiRef, type RoomRef } from "./store.ts";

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

test("a preview going on is no change for the overlay outside the route's panel; its start, pause, view and all else are", () => {
  const walk = { playing: true, s: 5, max: 100, cum: [0, 100], speed: 1, view: "map" as const, here: { b: "MS", level: "2" }, walked: 5, meters: 100, live: false };
  const was = { ...ui.get(), walk }, step = { ...walk, s: 9, walked: 9, here: { b: "", level: "" } };
  assert.equal(still(was, { ...was, walk: step }), was);
  for (const walk of [{ ...step, playing: false }, { ...step, view: "follow" as const }, { ...step, speed: 2 }, { ...step, s: 0 }, null]) {
    const now = { ...was, walk };
    assert.equal(still(was, now), now);
  }
  const now = { ...was, walk: step, floor: "MS/F01" };
  assert.equal(still(was, now), now);
});
