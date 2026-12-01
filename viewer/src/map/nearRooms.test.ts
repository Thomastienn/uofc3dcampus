import assert from "node:assert/strict";
import { test } from "node:test";
import type { Room } from "../campus/floors.ts";
import type { Built } from "../campus/scene.ts";
import type { TrackState } from "./floorTrack.ts";
import { nearRooms, yourFloor } from "./nearRooms.ts";

const room = (id: string, x: number, z: number): Room => [id, x, z, ""];
const building = (id: string, floors: [string, number, Room[]][]) =>
  ({ id, floors: floors.map(([f, y, rooms]) => ({ id: `${id}/${f}`, y, rooms })) }) as unknown as Built;

const A = building("A", [["B1", -4, [room("010", 0, 0)]], ["1", 0, [room("100", 0, 0), room("101", 10, 0), room("102", 30, 0)]], ["2", 4, [room("200", 0, 0)]]]);
const B = building("B", [["1", 0, [room("100", 20, 0)]]]);
const out: TrackState = { kind: "outdoor" };
const inA2: TrackState = { kind: "indoor", building: "A", floor: "A/2", confidence: "guess", candidates: [] };

test("yourFloor: the shown floor, else the tracked one, else the ground floor", () => {
  assert.equal(yourFloor(A, "A/B1", inA2)?.id, "A/B1");
  assert.equal(yourFloor(A, "B/1", inA2)?.id, "A/2"); // another building's floor is shown: tracked
  assert.equal(yourFloor(B, null, inA2)?.id, "B/1"); // tracked in another building: ground floor
  assert.equal(yourFloor(A, null, out)?.id, "A/1");
  assert.equal(yourFloor(building("C", []), null, out), undefined);
});

test("nearRooms: nearest first across buildings, within accuracy plus slack, none when the fix is too poor", () => {
  const ground = (b: Built) => yourFloor(b, null, out);
  const ids = (fix: { x: number; z: number; accuracy: number }, n?: number) =>
    nearRooms([A, B], fix, ground, n).map(([b, , r, m]) => `${b.id} ${r[0]} ${m}`);
  assert.deepEqual(ids({ x: 0, z: 0, accuracy: 10 }), ["A 100 0", "A 101 10", "B 100 20"]); // A 102 at 30 m is past 10 + 15
  assert.deepEqual(ids({ x: 0, z: 0, accuracy: 20 }, 2), ["A 100 0", "A 101 10"]);
  assert.deepEqual(ids({ x: 0, z: 0, accuracy: 61 }), []);
  assert.deepEqual(nearRooms([A], { x: 0, z: 0, accuracy: 5 }, (b) => yourFloor(b, null, inA2)).map(([, , r]) => r[0]), ["200"]);
});
