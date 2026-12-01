import assert from "node:assert/strict";
import { test } from "node:test";
import { buildingId, floorIn, floorY, resolve, type BuildingData } from "./floors.ts";

const ST: BuildingData = {
  id: "ST",
  base: 10,
  floors: [
    { id: "ST/1", y: 0, rooms: [["101", 1, 2, "ST/1/s1"]] },
    { id: "ST/2", y: 4.5, rooms: [["201", 3, 4, "ST/2/s1"]] },
  ],
};
const built = new Map([["ST", ST]]);

test("buildingId reads the building code from a floor id", () => {
  assert.equal(buildingId("ST/2"), "ST");
  assert.equal(buildingId("outdoor"), "outdoor");
});

test("floorIn finds a floor with its building, undefined when not loaded", () => {
  assert.deepEqual(floorIn(built, "ST/2"), [ST, ST.floors[1]]);
  assert.equal(floorIn(built, "ST/9"), undefined);
  assert.equal(floorIn(built, "MS/1"), undefined);
  assert.equal(floorIn(built, "outdoor"), undefined);
});

test("floorY is the ground floor plus the floor height times the spacing", () => {
  assert.equal(floorY(ST, ST.floors[0], 3), 10);
  assert.equal(floorY(ST, ST.floors[1], 1), 14.5);
  assert.equal(floorY(ST, ST.floors[1], 2), 19);
});

test("resolve finds a UI room ref's building, floor and room, null when any is missing", () => {
  const ref = { b: "ST", bName: "Science Theatres", f: "ST/2", level: "2", room: "201" };
  assert.deepEqual(resolve(built, ref), [ST, ST.floors[1], ST.floors[1].rooms[0]]);
  assert.equal(resolve(built, { ...ref, room: "999" }), null);
  assert.equal(resolve(built, { ...ref, f: "ST/9" }), null);
  assert.equal(resolve(built, { ...ref, b: "MS" }), null);
});
