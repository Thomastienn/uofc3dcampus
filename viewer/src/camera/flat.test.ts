import assert from "node:assert/strict";
import { test } from "node:test";
import * as THREE from "three";
import { drawnFlat, flat, flatten, isFlat, pixelRay } from "./flat.ts";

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

test("pixelRay starts at the camera's height, above the ground it picks, flat or not, in either depth convention", () => {
  for (const t of [0, 1]) for (const reversed of [false, true]) {
    const c = cam();
    (c as unknown as { _reversedDepth: boolean })._reversedDepth = reversed; // set by the renderer
    c.updateProjectionMatrix();
    Object.assign(flat, { t, d: 100 });
    flatten(c);
    const r = pixelRay(c, 0.3, 0.2, new THREE.Ray());
    flat.t = 0;
    assert.ok(Math.abs(r.origin.y - 100) < 1e-3 && r.direction.y < 0, `t ${t}, reversed ${reversed}: from y ${r.origin.y}`);
  }
});

test("flat: MapControls mouse pan keeps the ground under the cursor only in screen space (topDown.ts limits)", async () => {
  const { MapControls } = await import("three/addons/controls/MapControls.js");
  const W = 1200, H = 800, on = () => {};
  const el = { clientWidth: W, clientHeight: H, style: {}, addEventListener: on, removeEventListener: on, getBoundingClientRect: () => ({ left: 0, top: 0, width: W, height: H }),
    getRootNode: () => ({ addEventListener: on, removeEventListener: on }), ownerDocument: { addEventListener: on, removeEventListener: on } };
  const moved = (screenSpace: boolean) => {
    const c = new THREE.PerspectiveCamera(45, W / H, 1, 20000), m = new MapControls(c, el as unknown as HTMLElement);
    m.minPolarAngle = m.maxPolarAngle = 1e-4; // 2D
    m.screenSpacePanning = screenSpace;
    c.position.set(0, 60, 0.006);
    m.update();
    c.updateMatrixWorld();
    Object.assign(flat, { t: 1, d: 60 });
    flatten(c);
    const px = (p: THREE.Vector3) => ((p.clone().project(c).x + 1) / 2) * W, r = pixelRay(c, (400 / W) * 2 - 1, 0, new THREE.Ray());
    const under = r.at(-r.origin.y / r.direction.y, new THREE.Vector3()); // the ground under x = 400 px
    const at = { clientX: 400, clientY: H / 2 }, to = { clientX: 600, clientY: H / 2 };
    const mc = m as unknown as { _handleMouseDownPan(e: object): void; _handleMouseMovePan(e: object): void };
    mc._handleMouseDownPan(at);
    mc._handleMouseMovePan(to);
    c.updateMatrixWorld();
    flat.t = 0;
    return px(under) - 400;
  };
  assert.ok(Math.abs(moved(true) - 200) < 0.5);
  assert.ok(moved(false) < 20); // its raycast pan assumes a perspective projection: the ground crawls
});

test("the map is drawn flat on the bare map only, under the map camera, settled straight down", () => {
  const eased = (deg: number) => 1 - 3 * (deg / 8) ** 2 + 2 * (deg / 8) ** 3; // topDown.ts project()
  assert.equal(isFlat(true, true, eased(1e-4 * (180 / Math.PI))), true); // 2D at rest is a hair off straight down
  assert.equal(isFlat(true, true, eased(0.1)), false); // still easing
  assert.equal(isFlat(true, true, 0), false); // 3D
  assert.equal(isFlat(false, true, 1), false); // Low and up
  assert.equal(isFlat(true, false, 1), false); // a walk, the drone or Explore looking down
});

test("drawn flat: a roof stays over its footprint with the view moved off the middle for a panel, and the ground stays put", () => {
  const p = cam(), f = cam();
  for (const c of [p, f]) c.setViewOffset(1500, 1000, -200, 300, 1500, 1000);
  Object.assign(flat, { t: 1, d: 100 }), (drawnFlat.value = true);
  flatten(f);
  const ground = ndc(f, 30, 0, 10), roof = ndc(f, 30, 40, 10);
  assert.ok(Math.abs(ground.x - roof.x) < 1e-9 && Math.abs(ground.y - roof.y) < 1e-9);
  assert.ok(ground.distanceTo(ndc(p, 30, 0, 10).setZ(ground.z)) < 1e-9);
  Object.assign(flat, { t: 0 }), (drawnFlat.value = false);
});
