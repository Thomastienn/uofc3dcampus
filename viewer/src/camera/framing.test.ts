import assert from "node:assert/strict";
import { test } from "node:test";
import * as THREE from "three";
import type { Built } from "../campus/scene.ts";
import type { Stage } from "../stage.ts";
import { campusFraming } from "./framing.ts";

/** Where a building 100 m across at (50, 20) puts the camera on closing, seen from `dist` m on a screen `aspect` wide: [x, z, size], or null when it stays. */
function closed(dist: number, aspect: number) {
  const camera = new THREE.PerspectiveCamera(45, aspect), controls = { target: new THREE.Vector3(70, 5, 20) };
  camera.position.set(70, 5 + dist, 20);
  let to: number[] | null = null;
  const { leaveBuilding } = campusFraming({ y: () => 0, camera, controls } as unknown as Stage, (at, size) => void (to = [at.x, at.z, size]));
  leaveBuilding({ base: 2, entry: { center: [50, 20], size: [100, 40] }, floors: [] } as unknown as Built);
  return to;
}

test("closing a building backs out of a close view to all of it, farther on a narrow screen; a far view stays", () => {
  assert.deepEqual(closed(45, 1.6), [50, 20, 150]);
  assert.deepEqual(closed(45, 0.5), [50, 20, 300]);
  assert.deepEqual([closed(200, 1.6), closed(400, 0.5)], [null, null]);
});

test("with browser storage blocked the main campus is framed, and other sites still open", () => {
  const was = Object.getOwnPropertyDescriptor(globalThis, "localStorage")!;
  Object.defineProperty(globalThis, "localStorage", { configurable: true, get() { throw new Error("SecurityError"); } });
  try {
    const seen: number[] = [];
    const { frameSites, goToCampus } = campusFraming({ y: () => 0 } as unknown as Stage, (at) => void seen.push(at.x));
    const views = frameSites([{ id: "ES" }, { id: "HMRB" }], (id) => (id === "ES" ? [0, 0] : [900, 0]), 300);
    goToCampus(Object.keys(views)[1]);
    assert.deepEqual(seen, [0, 900]);
  } finally {
    Object.defineProperty(globalThis, "localStorage", was);
  }
});
