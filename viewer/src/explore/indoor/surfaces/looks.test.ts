import assert from "node:assert/strict";
import { test } from "node:test";
import type { Face } from "./faces.ts";
import { seenWindows, sideOf, wallOf, type Rooms } from "./looks.ts";

const north: [number, number] = [0, -1]; // x east, z south
const face = (nx: number, nz: number, label = "12"): Face => ({ x: 0, z: 0, ux: 1, uz: 0, length: 4, nx, nz, space: { label, kind: "room", ring: [] } as unknown as Face["space"], panes: [{ from: 1, to: 2, deep: 0.3, full: false }] });

test("a room that faces north has its left wall in the west", () => {
  assert.equal(sideOf(face(0, 1), north), "front");
  assert.equal(sideOf(face(0, -1), north), "back");
  assert.equal(sideOf(face(1, 0), north), "left");
  assert.equal(sideOf(face(-1, 0), north), "right");
});

test("a wall has its own look, else that of the room, and none where no photo shows the room", () => {
  const rooms: Rooms = { "12": { faces: north, walls: { all: { kind: "paint", color: "#ffffff" }, back: { kind: "brick", color: "#a05030" } } } };
  assert.equal(wallOf(rooms, face(0, -1))?.kind, "brick");
  assert.equal(wallOf(rooms, face(1, 0))?.kind, "paint");
  assert.equal(wallOf(rooms, face(1, 0, "13")), undefined);
  assert.equal(wallOf(rooms, undefined), undefined);
});

test("a wall that photos show without windows gets none, and where they are not known the guess stays", () => {
  const rooms: Rooms = { "12": { faces: north, windows: ["left"] }, "13": { faces: north } };
  assert.deepEqual(seenWindows(rooms, [face(1, 0), face(0, 1), face(0, 1, "13"), face(0, 1, "14")]).map((f) => f.panes.length), [1, 0, 1, 1]);
});
