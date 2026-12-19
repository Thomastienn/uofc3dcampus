import assert from "node:assert/strict";
import { test } from "node:test";
import type { Bookable } from "../../booking/match.ts";
import type { Place } from "../../map/places/places.ts";
import { studyFurniture } from "./study.ts";

const library: Bookable = {
  rooms: [], source: "", groups: {
    1: { name: "Workrooms", lid: 1, listed: true, oneTap: false, emailDomains: [], terms: null },
    2: { name: "Mac Pro Workstations", lid: 1, listed: true, oneTap: false, emailDomains: [], terms: null },
  },
  items: ["150A", "211", "100"].map((label, i) => ({
    eid: i, name: label, label, f: "TFDL/F01", lid: 1, gid: i === 2 ? 2 : 1, capacity: 4,
    guess: i === 1 ? "subdivided since our plan" : undefined,
  })),
};

test("bookings furnish matched workrooms, skipping guesses and single workstations", () => {
  const get = studyFurniture([], library);
  assert.deepEqual(get("TFDL/F01", "150a"), { use: "MEETING ROOM", cap: 4 });
  assert.equal(get("TFDL/F02", "150A"), undefined);
  assert.equal(get("TFDL/F01", "211"), undefined);
  assert.equal(get("TFDL/F01", "100"), undefined);
});

test("study furniture requires a specific use, exact room and known capacity", () => {
  const place = (room: string, note: string, capacity: number | null): Place => ({
    id: room, name: room, b: "AB", room, kind: "study", floorId: "AB/F01", x: 0, z: 0, precision: "room",
    attrs: { NOTES: note, CAPACITY: capacity },
  });
  const get = studyFurniture([
    place("101", "Classroom", 42), place("102", "Breakout Room", 8), place("103", "Arts Computer Lab", 20),
    place("104", "Hallway - Tables & Chairs", 12), place("105", "Classroom", null), place("106", "Breakout Room", 0),
    { ...place("107", "Classroom", 10), precision: "building" },
  ], library);
  assert.deepEqual(get("AB/F01", "101"), { use: "CLAS", cap: 42 });
  assert.equal(get("AB/F01", "102")?.use, "MEETING ROOM");
  assert.equal(get("AB/F01", "103")?.use, "COMPUTER LAB");
  const both = studyFurniture([{ ...place("150A", "Breakout Room", 10), floorId: "TFDL/F01" }], library);
  assert.equal(both("TFDL/F01", "150A")?.cap, 10, "the seats listed, not how many may book");
  for (const room of ["104", "105", "106", "107"]) assert.equal(get("AB/F01", room), undefined);
});
