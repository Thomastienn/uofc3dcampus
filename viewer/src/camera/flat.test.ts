import assert from "node:assert/strict";
import { test } from "node:test";
import * as THREE from "three";
import { flat, flatten, pixelRay } from "./flat.ts";

// a camera 100 m up looking straight down
const cam = () => {
  const c = new THREE.PerspectiveCamera(45, 1.5, 1, 20000);
  c.position.set(0, 100, 0);
  c.rotation.set(-Math.PI / 2, 0, 0);
  c.updateMatrixWorld();
  return c;
};
const ndc = (c: THREE.Camera, x: number, y: number, z: number) => new THREE.Vector3(x, y, z).project(c);

test("flat: a roof projects where its footprint does, and the ground keeps the perspective size at d", () => {
  const p = cam(), f = cam();
  Object.assign(flat, { t: 1, d: 100 });
  flatten(f);
  const ground = ndc(f, 30, 0, 10), roof = ndc(f, 30, 40, 10);
  assert.ok(Math.abs(ground.x - roof.x) < 1e-9 && Math.abs(ground.y - roof.y) < 1e-9);
  assert.ok(ground.distanceTo(ndc(p, 30, 0, 10).setZ(ground.z)) < 1e-9);
  assert.ok(Math.abs(ndc(p, 30, 40, 10).x) > Math.abs(ground.x)); // in perspective the roof leans out
  assert.ok(roof.z > -1 && roof.z < 1 && ground.z > roof.z); // in the depth range, roof nearer
  // a pixel's ray goes straight down from above the point
  const r = pixelRay(f, ground.x, ground.y, new THREE.Ray());
  assert.ok(r.direction.distanceTo(new THREE.Vector3(0, -1, 0)) < 1e-6 && Math.abs(r.origin.x - 30) < 1e-6 && Math.abs(r.origin.z - 10) < 1e-6);
  flat.t = 0;
});
