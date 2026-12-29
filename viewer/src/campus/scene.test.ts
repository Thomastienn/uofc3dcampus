import assert from "node:assert/strict";
import { test } from "node:test";
import * as THREE from "three";
import { campusScene, type Built } from "./scene.ts";

/** A building at ground height `base` with floors at heights `ys`. */
const building = (id: string, base: number, ys: number[]) =>
  ({ id, base, floors: ys.map((y, i) => ({ id: `${id}/${i}`, order: i, y, group: new THREE.Group(), rooms: [] })) }) as unknown as Built;
const shown = (b: Built) => b.floors.map((f) => f.group.visible);

test("showFloor cuts a neighbour's floors above the shown floor's height, and gives them back after", () => {
  const campus = campusScene(() => 0);
  const a = building("A", 0, [0, 4, 8]), b = building("B", 2, [0, 4, 8]); // B stands 2 m higher: its 0 m floor is at 2 m
  campus.add(a);
  campus.add(b);
  campus.select("A");
  campus.showFloor("A/1", new Map([[b, undefined]])); // 4 m up
  assert.deepEqual(shown(a), [true, true, false]);
  assert.deepEqual(shown(b), [true, false, false]); // its floors at 6 and 10 m are above 4 m (+1 m slack)
  campus.showFloor(null);
  assert.deepEqual(shown(b), [true, true, true]);
});

test("a route's buildings are each cut down to the floor given for them, also with none selected", () => {
  const campus = campusScene(() => 0);
  const a = building("A", 0, [0, 4, 8]), b = building("B", 0, [0, 4, 8]);
  campus.add(a);
  campus.add(b);
  campus.showFloor(null, new Map([[a, a.floors[1]], [b, b.floors[0]]]));
  assert.deepEqual([shown(a), shown(b)], [[true, true, false], [true, false, false]]);
  assert.deepEqual([...campus.shown], ["A/1", "B/0"]);
  campus.select("B");
  campus.showFloor("B/2", new Map([[a, a.floors[1]], [b, b.floors[0]]])); // the user's own pick wins in the selected one
  assert.deepEqual([shown(a), shown(b)], [[true, true, false], [true, true, true]]);
  campus.showFloor(null);
  assert.deepEqual([shown(a), campus.shown.size], [[true, true, true], 0]);
});

test("a building that loads after the floors were spaced out stands spaced out too", () => {
  const campus = campusScene(() => 0), late = building("A", 0, [0, 4, 8]);
  campus.setExplode(3);
  campus.add(late);
  assert.deepEqual(late.floors.map((f) => f.group.position.y), [0, 12, 24]);
});
