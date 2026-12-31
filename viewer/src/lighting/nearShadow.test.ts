import assert from "node:assert/strict";
import { test } from "node:test";
import * as THREE from "three";
import { nearShadow, nearU, places } from "./nearShadow.ts";

const dir = new THREE.Vector3(-300, 280, 200).normalize(), u = new THREE.Vector3(0, 1, 0).cross(dir).normalize(), v = dir.clone().cross(u), BACK = 2000;
/** Where a shadow camera of half-size w x h round c sees p: x, y and depth, 0..1, as three's shadow matrix gives them. */
const seen = (c: THREE.Vector3, w: number, h: number, p: THREE.Vector3) => {
  const cam = new THREE.OrthographicCamera(-w, w, h, -h, 1, 2 * BACK);
  cam.position.copy(c).addScaledVector(dir, BACK);
  cam.lookAt(c);
  cam.updateMatrixWorld();
  return p.clone().project(cam).multiplyScalar(0.5).addScalar(0.5);
};

test("a spot's place in the big square turns into its place in the near one, a hand nearer the sun", () => {
  const big = new THREE.Vector3(40, 3, -25), mid = new THREE.Vector3(12, 5, 8), p = new THREE.Vector3(20, 4, 3);
  const k = places({ x: big.x, y: big.y, z: big.z, r: 128 }, mid, mid, u, v, dir, BACK, false), a = seen(big, 128, 128, p), b = seen(mid, 28, 14, p);
  assert.ok(Math.abs(a.x * k[0] + k[2] - b.x) < 1e-6 && Math.abs(a.y * k[1] + k[3] - b.y) < 1e-6);
  assert.ok(Math.abs((a.z + k[8] - b.z) * (2 * BACK - 1) + 0.02) < 1e-4);
});

test("a street past the big square has a place in the wide one", () => {
  const big = new THREE.Vector3(), mid = new THREE.Vector3(-250, 0, 300), house = new THREE.Vector3(-900, 5, 1100);
  const k = places({ x: 0, y: 0, z: 0, r: 500 }, mid, mid, u, v, dir, BACK, false, true), a = seen(big, 500, 500, house), b = seen(mid, 1900, 1500, house);
  assert.ok(a.x < 0 || a.x > 1 || a.y < 0 || a.y > 1);
  assert.ok(b.x > 0 && b.x < 1 && b.y > 0 && b.y < 1);
  assert.ok(Math.abs(a.x * k[0] + k[2] - b.x) < 1e-6 && Math.abs(a.y * k[1] + k[3] - b.y) < 1e-6);
});

test("the big square's camera counts depth as the renderer does from the first frame, before three has drawn a shadow", () => {
  for (const reversedDepthBuffer of [true, false]) {
    const sun = new THREE.DirectionalLight(), { camera } = sun.shadow;
    nearShadow({ shadowMap: {}, capabilities: { reversedDepthBuffer } } as unknown as THREE.WebGLRenderer, sun).set(true);
    const depth = (z: number) => new THREE.Vector3(0, 0, z).applyMatrix4(camera.projectionMatrix).z;
    assert.equal(depth(-camera.near) > depth(-camera.far), reversedDepthBuffer);
  }
});

test("the two squares are drawn on their own: all when others ask, the near one a frame later and when the eye has gone on", () => {
  const shadowMap = { needsUpdate: false, autoUpdate: false }, sun = new THREE.DirectionalLight(), cam = new THREE.PerspectiveCamera();
  const s = nearShadow({ shadowMap, capabilities: { reversedDepthBuffer: true } } as unknown as THREE.WebGLRenderer, sun);
  /** A frame with the eye at x, up m over the ground: which parts are drawn, as three asks for them. */
  const frame = (x: number, up = 2, refit = false) => {
    cam.position.set(x, up, 0);
    s.frame({ x: 0, y: 0, z: 0, r: 128 }, u, v, dir, BACK, cam, 0, refit);
    if (!shadowMap.needsUpdate && !shadowMap.autoUpdate) return "";
    const n = sun.shadow.getViewportCount();
    shadowMap.needsUpdate = false;
    return Array.from({ length: n }, (_, i) => (sun.shadow.getViewport(i).y ? "near" : "big")).join("+");
  };
  s.set(true);
  assert.equal(frame(0), "big+near"); // the first time both, or it would show without
  assert.equal(frame(0), "");
  assert.equal(frame(1), "");
  assert.equal(frame(20), "near");
  shadowMap.needsUpdate = true;
  assert.equal(frame(20), "big");
  assert.equal(frame(20), "near");
  assert.equal(nearU[14], 1);
  assert.equal(frame(90, 40), "near"); // from the map's height the wide square takes its place, drawn once
  assert.deepEqual([nearU[14], nearU[15]], [0, 1]);
  assert.equal(frame(400, 300), ""); // and stays, wherever the eye goes
  shadowMap.needsUpdate = true;
  assert.equal(frame(400, 300, true), "big"); // the big square moved: the wide one holds
  assert.equal(frame(400, 300), "");
  shadowMap.needsUpdate = true;
  assert.equal(frame(400, 300), "big"); // something new casts: it follows
  assert.equal(frame(400, 300), "near");
  assert.equal(frame(90), "near");
  assert.equal(nearU[15], 0);
  s.set(false);
  assert.equal(frame(0), "big");
  assert.equal(nearU[12], 0);
});
