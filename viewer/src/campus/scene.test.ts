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
  campus.showFloor("A/1", [b]); // 4 m up
  assert.deepEqual(shown(a), [true, true, false]);
  assert.deepEqual(shown(b), [true, false, false]); // its floors at 6 and 10 m are above 4 m (+1 m slack)
  campus.showFloor(null);
  assert.deepEqual(shown(b), [true, true, true]);
});
