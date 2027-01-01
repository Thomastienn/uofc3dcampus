import assert from "node:assert/strict";
import { test } from "node:test";
import * as THREE from "three";
import { snapFit, sunShadows, viewFit } from "./shadows.ts";

const cam = (pitch: number) => {
  const c = new THREE.PerspectiveCamera(90, 1, 1, 1000);
  c.position.set(10, 100, 20);
  c.rotation.set(pitch, 0, 0);
  c.updateMatrixWorld();
  return c;
};

test("a camera looking straight down fits the square it sees plus the margin; one seeing the horizon does not fit", () => {
  const f = viewFit(cam(-Math.PI / 2), 0)!;
  assert.ok(Math.abs(f.x - 10) < 1e-6 && Math.abs(f.z - 20) < 1e-6 && f.y === 0);
  assert.ok(Math.abs(f.r - (100 * Math.SQRT2 + 40)) < 1e-6);
  assert.equal(viewFit(cam(0), 0), null);
  assert.equal(viewFit(cam(-Math.PI / 2), 150), null); // camera under the ground
});

test("snapping rounds r up to a power of root 2 and the centre to whole texels, keeping its depth along the sun", () => {
  const dir = new THREE.Vector3(-300, 280, 200).normalize();
  const u = new THREE.Vector3(0, 1, 0).cross(dir).normalize(), v = dir.clone().cross(u);
  const a = snapFit({ x: 101.3, y: 2, z: -57.9, r: 150 }, u, v, 2048);
  assert.equal(a.r, 2 ** 7.5);
  const texel = (2 * a.r) / 2048, c = new THREE.Vector3(a.x, a.y, a.z);
  for (const axis of [u, v]) assert.ok(Math.abs(c.dot(axis) / texel - Math.round(c.dot(axis) / texel)) < 1e-6);
  assert.ok(Math.abs(c.dot(dir) - new THREE.Vector3(101.3, 2, -57.9).dot(dir)) < 1e-9);
  // a nudge under half a texel from a snapped centre lands back on it
  const n = c.clone().addScaledVector(u, texel * 0.2).addScaledVector(v, -texel * 0.3);
  const b = snapFit({ x: n.x, y: n.y, z: n.z, r: 160 }, u, v, 2048);
  assert.ok(new THREE.Vector3(b.x, b.y, b.z).distanceTo(c) < 1e-9 && b.r === a.r);
});

test("in motion the shadow square goes with the view, drawn now and then: it never falls back to the whole campus, and at rest it stays", () => {
  const sun = new THREE.DirectionalLight(), c = new THREE.PerspectiveCamera(45, 1.6, 1, 20000), shadowMap = { needsUpdate: false };
  sun.position.set(-300, 280, 200);
  sun.shadow.mapSize.setScalar(4096);
  const s = sunShadows({ shadowMap } as THREE.WebGLRenderer, sun, c, () => 0), r = () => sun.shadow.camera.right;
  s.fit(1200);
  const at = (x: number) => (c.position.set(x, 120, 100), c.lookAt(x, 0, 0), c.updateMatrixWorld());
  at(0);
  s.frame(0, true, true, false);
  s.frame(300, true, true, false);
  assert.ok(r() < 400);
  let drawn = 0;
  for (let i = 1; i <= 200; i++) {
    at(i * 2);
    drawn += +s.frame(300 + i * 16, true, true, false);
    const t = sun.target.position, f = viewFit(c, 0)!;
    assert.ok(r() < 600, "sharp all the way");
    assert.ok(Math.hypot(t.x - f.x, t.z - f.z) + f.r < r() * 1.15, "over what is seen, or all but");
  }
  assert.ok(drawn > 1 && drawn < 20, `drawn ${drawn} times in 200 frames`);
  assert.equal(s.frame(4000, true, true, false), false, "no change a moment after it stops");
});
