import assert from "node:assert/strict";
import { test } from "node:test";
import * as THREE from "three";
import { blinkOn, carLamps, lampsOn } from "./lamps.ts";

const SEDAN = { tail: [0.4, 0.72, 0.72, 0.84, -2.329], front: [0.676, 0.54, 2.329] };
const id = new THREE.Matrix4(), flat = () => 0, dark = { value: 0 };
const at = (im: THREE.Object3D, i: number) => {
  const m = new THREE.Matrix4();
  (im as THREE.InstancedMesh).getMatrixAt(i, m);
  return { p: new THREE.Vector3().setFromMatrixPosition(m), lit: m.determinant() !== 0 };
};

test("blinkers run at 1.5 Hz, lit for the first 55% of each period", () => {
  assert.deepEqual([0, 0.3, 0.4, 0.6, 0.7, 2].map(blinkOn), [true, true, false, false, true, true]);
});

test("a left blinker lights the +x corners, rear and front; a right one the -x", () => {
  const L = carLamps([SEDAN], 2, flat, dark), [, amber] = L.group.children;
  L.place(0, 1, id, 0, -1, 0);
  const rear = at(amber, 2), front = at(amber, 3);
  assert.ok(rear.lit && front.lit);
  assert.ok(rear.p.x > 0.6 && front.p.x > 0.6);
  assert.ok(rear.p.z < -2.33 && front.p.z > 2.33);
  L.place(0, 1, id, 0, 1, 0);
  assert.ok(at(amber, 2).p.x < -0.6 && at(amber, 3).p.x < -0.6);
  L.place(0, 1, id, 0, 1, 0.5); // dark half of the period
  assert.ok(!at(amber, 2).lit && !at(amber, 3).lit);
  assert.ok(!at(amber, 0).lit); // slot 0 never placed
});

test("brake lights show only while braking, at both tail lamps", () => {
  const L = carLamps([SEDAN], 1, flat, dark), [red] = L.group.children;
  L.place(0, 0, id, 0, 0, 0);
  assert.ok(!at(red, 0).lit && !at(red, 1).lit);
  L.place(0, 0, id, 1, 0, 0);
  const l = at(red, 0), r = at(red, 1);
  assert.ok(l.lit && r.lit);
  assert.ok(Math.abs(l.p.x - 0.56) < 1e-6 && Math.abs(r.p.x + 0.56) < 1e-6 && l.p.z < -2.329);
});

test("lamps follow the car: a car heading east has its left (+x) side to the north (-z)", () => {
  const L = carLamps([SEDAN], 1, flat, dark), [, amber] = L.group.children;
  L.place(0, 0, new THREE.Matrix4().makeRotationY(Math.PI / 2).setPosition(100, 0, 50), 0, -1, 0);
  const front = at(amber, 1).p;
  assert.ok(front.x > 102 && front.z < 50);
});

test("after dusk headlights and dim tail lamps come on; braking brightens the tails", () => {
  const L = carLamps([SEDAN], 1, flat, dark), [red, , white] = L.group.children as THREE.InstancedMesh[], c = new THREE.Color();
  dark.value = 1;
  try {
    L.place(0, 0, id, 0, 0, 0);
    assert.ok(at(white, 0).lit && at(white, 1).lit && at(white, 0).p.z > 2.329);
    assert.ok(at(red, 0).lit);
    const dim = (red.getColorAt(0, c), c.r);
    L.place(0, 0, id, 1, 0, 0);
    assert.ok((red.getColorAt(0, c), c.r) > 3 * dim);
    dark.value = 0;
    L.place(0, 0, id, 0, 0, 0);
    assert.ok(!at(white, 0).lit && !at(red, 0).lit);
  } finally {
    dark.value = 0;
  }
});

test("each car's lights trip at its own point through dusk", () => {
  assert.ok(!lampsOn(0, 0.05) && lampsOn(0, 0.11) && lampsOn(5, 0.41));
  const on = Array.from({ length: 100 }, (_, i) => lampsOn(i, 0.25)).filter(Boolean).length;
  assert.ok(on > 30 && on < 70);
});
