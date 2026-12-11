import { test } from "node:test";
import assert from "node:assert/strict";
import * as THREE from "three";
import { looks, onWall, shutterMatrix } from "./closedLook.ts";
import type { UIState } from "../ui/store.ts";

const state = (b: string) => (({ AD: "open", SS: "closed", MS: "unknown" }) as const)[b] ?? "unknown";
const route = (r: Partial<NonNullable<UIState["route"]>>) => r as UIState["route"];
const at = new Date(0);

test("the layer tints every building with known hours, none with unknown", () => {
  assert.deepEqual(Object.fromEntries(looks(["AD", "SS", "MS"], state, null, true)), { AD: "open", SS: "closed" });
});

test("with the layer off only the route's closed buildings are tinted: gone round, or closed when it gets there", () => {
  const r = route({ shut: ["SS"], warnings: [{ b: "ICT", kind: "closed", at, change: null }, { b: "AD", kind: "closing", at, change: null }] });
  assert.deepEqual(Object.fromEntries(looks(["AD", "SS", "MS", "ICT"], state, r, false)), { SS: "closed", ICT: "closed" });
  assert.equal(looks(["AD"], state, null, false).size, 0);
});

test("the route's closed wins over the layer's open (closed when the route gets there)", () => {
  const r = route({ warnings: [{ b: "AD", kind: "closed", at, change: null }] });
  assert.equal(looks(["AD"], state, r, true).get("AD"), "closed");
});

test("a shutter stands on the door's floor, just outside it, facing out, as wide as the door", () => {
  const p = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3();
  shutterMatrix([10, 20, Math.PI / 2, 1.8, 4], 1050).decompose(p, q, s);
  assert.ok(Math.abs(p.x - 10.15) < 1e-9 && Math.abs(p.z - 20) < 1e-9 && p.y === 1054); // rot pi/2: +z out is world +x
  assert.ok(Math.abs(s.x - 1.8) < 1e-9 && s.y === 1);
  const out = new THREE.Vector3(0, 0, 1).applyQuaternion(q);
  assert.ok(out.distanceTo(new THREE.Vector3(1, 0, 0)) < 1e-9);
});

// a wall along z = wz (rot 0: +z out), met from either side within reach
const wallAt = (wz: number) => (from: THREE.Vector3, dir: THREE.Vector3) => {
  const d = (wz - from.z) / dir.z;
  return d >= 0 && d <= 7 ? d : null;
};

test("a door point inside the model moves out onto its wall, keeping its facing", () => {
  const [x, z, rot] = onWall([0, 0, 0, 1.8, 0], 1, wallAt(3));
  assert.deepEqual([x, z, rot], [0, 3, 0]);
});

test("a door facing inward is turned round to face the side its wall was met from", () => {
  const [x, z, rot] = onWall([0, 0, 0, 1.8, 0], 1, wallAt(-2));
  assert.deepEqual([x, z, rot], [0, -2, Math.PI]);
});

test("no wall in reach, or one far past the door: the door stays as planned", () => {
  assert.deepEqual(onWall([5, 5, 1, 1.8, 0], 1, () => null), [5, 5, 1, 1.8, 0]);
  assert.deepEqual(onWall([0, 0, 0, 1.8, 0], 1, (f, d) => (d.z < 0 ? 6 + 3 : null)), [0, 0, 0, 1.8, 0]); // a wall 3 m past it
});
