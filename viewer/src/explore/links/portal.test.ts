import assert from "node:assert/strict";
import { test } from "node:test";
import * as THREE from "three";
import type { Way } from "./classify";
import { shaft } from "./portal.ts";

const way: Way = { kind: "open", x: 5, z: 0, ux: 1, uz: 0, step: 1, stretches: [{ t: [-2, 2], near: 0, far: 0, sides: [[0, 0], [0, 0]] }], slope: { on: "here", length: 4 } };

test("the high spaces give way over a ramp up, and to nothing else", () => {
  assert.equal(shaft([{ ...way, step: -1 }, { ...way, slope: undefined }]), null);
  const out = (x: number, z: number) => shaft([way])!.some((p) => p.distanceToPoint(new THREE.Vector3(x, 0, z)) > 0);
  assert.deepEqual([out(3, 0), out(3, 1.9), out(3, 2.1), out(0.9, 0), out(1.1, 0)], [false, false, true, true, false]);
});
