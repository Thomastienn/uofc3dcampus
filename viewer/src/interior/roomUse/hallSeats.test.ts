import assert from "node:assert/strict";
import { test } from "node:test";
import type { Floor, NavGraph } from "../../../../schema/floorplan";
import type { Place } from "../../map/places/places.ts";
import { hallSeats } from "./hallSeats.ts";

// a hall 20 by 6 m with a door in the middle of the wall z = 0 and people walking down z = 3
const hall = { id: "AB/F01", spaces: [{ id: "h", kind: "corridor", polygon: [[0, 0], [20, 0], [20, 6], [0, 6]] }] } as unknown as Floor;
const node = (id: string, kind: string, point: number[]) => ({ id, kind, point, floorId: "AB/F01" });
const graph = { nodes: [node("a", "corridor", [0, 3]), node("b", "corridor", [20, 3]), node("d", "door", [10, 0])], edges: [{ from: "a", to: "b" }] } as unknown as NavGraph;
const same = { mpp: 1, origin: [0, 0] as [number, number] };
const row = (NOTES: string, CAPACITY: number | null): Place => ({ id: NOTES, name: NOTES, kind: "study", b: "AB", floorId: "AB/F01", room: null, x: 10, z: 1, precision: "point", attrs: { NOTES, CAPACITY } });
const seats = (note: string, n: number | null) => hallSeats(hall, same, graph, [row(note, n)], []) as { model: string; x: number; z: number; rot: number }[];

test("as many benches as the list has seats, backs to the wall, clear of the door and the way through", () => {
  const benches = seats("Open Area - Benches", 8);
  assert.equal(benches.length, 4);
  for (const b of benches) {
    assert.equal(b.model, "rc_bench");
    assert.ok(b.z < 0.5 ? Math.abs(b.rot) < 0.01 : b.z > 5.5 && Math.abs(Math.abs(b.rot) - Math.PI) < 0.01, `${b.z} ${b.rot}`);
    assert.ok(b.z > 1 || Math.abs(b.x - 10) > 1.2 + 0.6, "clear of the door");
  }
});

test("a chair at a cubicle faces the wall", () => {
  const chair = seats("Hallway - Cubicles", 1).find((p) => p.model === "rm_chair")!;
  assert.ok(chair.z < 3 ? Math.abs(Math.abs(chair.rot) - Math.PI) < 0.01 : Math.abs(chair.rot) < 0.01);
});

test("nothing where the list names no furniture, or a room's own", () => {
  assert.deepEqual([seats("Hallway", 14), seats("Classroom", 30), seats("Food Facility Seating", 50)], [[], [], []]);
});
