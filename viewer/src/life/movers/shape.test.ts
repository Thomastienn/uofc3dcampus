import assert from "node:assert/strict";
import { test } from "node:test";
import * as THREE from "three";
import { reachOf, shapeOf } from "./shape.ts";

const box = (w: number, h: number, l: number, y: number) => new THREE.BoxGeometry(w, h, l).translate(0, y + h / 2, 0);
const both = (...g: THREE.BufferGeometry[]) => new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(g.flatMap((x) => [...x.getAttribute("position").array]), 3));

test("a car is a body with a shorter cabin on it, a bus one box, whichever way its model faces", () => {
  const car = shapeOf(both(box(1.8, 0.9, 4.4, 0), box(1.5, 0.6, 2, 0.9)));
  assert.deepEqual([car.half, car.z0, car.z1, car.c0, car.c1].map((v) => +v.toFixed(2)), [0.9, -2.2, 2.2, -1, 1]);
  assert.ok(car.low < car.high);
  const bus = shapeOf(box(12, 3, 2.5, 0), "x");
  assert.deepEqual([bus.half, bus.z0, bus.z1, bus.low], [1.25, -6, 6, bus.high]);
});

test("the patch holds the body, the sky's shade round it and the whole shadow", () => {
  const s = shapeOf(box(2, 3, 12, 0));
  const [x0, x1, z0, z1] = reachOf(s, 3, 0); // the sun low on the left: 9 m of shadow to the right
  assert.ok(x0 < -2 && x1 > 10 && z0 < -7 && z1 > 7);
  assert.deepEqual(reachOf(s, 0, 0).map((v) => Math.round(v * 10) / 10), [-2.7, 2.7, -7.7, 7.7]);
});
