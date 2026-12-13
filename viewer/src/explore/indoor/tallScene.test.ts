import assert from "node:assert/strict";
import { test } from "node:test";
import * as THREE from "three";
import type { Built, BuiltFloor } from "../../campus/scene";
import type { Tall } from "./tallData.ts";
import { tallScene } from "./tallScene.ts";

const ring = (x0: number, x1: number) => [x0, 0, x1, 0, x1, 0, x1, 10, x1, 10, x0, 10, x0, 10, x0, 0];
const floor = (id: string, y: number, walls: number[]) => ({ id, y, group: new THREE.Group(), walls: Float32Array.from(walls), shell: 0 }) as unknown as BuiltFloor;
// F01 is a whole slab with a 10 m wide hall on its west half; F02 has only the east half.
const f1 = floor("B/F01", 0, ring(0, 20)), f2 = floor("B/F02", 4, ring(10, 20));
const b = { floors: [f1, f2] } as unknown as Built;
const hall: Tall = {
  floor: "B/F01", top: 8, rings: [[[0, 0], [10, 0], [10, 10], [0, 10]]], cut: [[[0.02, 0.02], [10, 0.02], [10, 9.98], [0.02, 9.98]]],
  edges: { "B/F02": [[10, 0, 10, 10, 1, 0], [0, 10, 10, 10, 0, 0]] },
};

test("standing in a tall space cuts its ceiling and its fixtures, and closes it with walls and a cap", () => {
  const scene = tallScene(b, f1, [hall])!;
  assert.equal(scene.holes.length, 1);
  assert.equal(scene.lit(5, 5), false);
  assert.equal(scene.lit(15, 5), true);
  assert.equal(f1.group.children.length, 2);
  scene.dispose();
  assert.equal(f1.group.children.length, 0);
});

test("beside a tall space the shell edge on the void has no facade", () => {
  const scene = tallScene(b, f2, [hall])!;
  assert.deepEqual([0, 4, 8, 12].map((i) => scene.open(i)), [false, false, false, true]); // the west side of F02's ring
  assert.deepEqual(scene.pit, []);
  scene.dispose();
});

test("floors with no tall space, or above its top, are left alone", () => {
  assert.equal(tallScene(b, f1, []), null);
  assert.equal(tallScene(b, floor("B/F03", 8, ring(0, 20)), [hall]), null);
});
