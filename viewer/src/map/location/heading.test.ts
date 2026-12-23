import assert from "node:assert/strict";
import { test } from "node:test";
import * as THREE from "three";
import { headingOf, locateTap, screenRotation } from "./heading.ts";

const near = (a: number, b: number) => assert.ok(Math.abs(a - b) < 1e-6, `${a} != ${b}`);

test("headingOf: iOS compass and Android absolute alpha, plus screen turn and declination, wrapped to 0..360", () => {
  near(headingOf({ alpha: 10, absolute: false, webkitCompassHeading: 0 }, 0)!, 13.5); // iOS wins over alpha
  near(headingOf({ alpha: 90, absolute: true }, 0)!, 283.5); // alpha counter-clockwise: 90 is facing west
  near(headingOf({ alpha: 0, absolute: true }, 90)!, 103.5); // landscape: the screen top is the device's right edge
  near(headingOf({ alpha: 10, absolute: true }, 0)!, 3.5); // 350 + 13.5 wraps
  assert.equal(headingOf({ alpha: 10, absolute: false }, 0), null); // relative orientation: no compass
  assert.equal(headingOf({ alpha: null, absolute: true }, 0), null);
});

test("screenRotation: top-down map with north up turns the arrow counter-clockwise for west", () => {
  const cam = new THREE.PerspectiveCamera(45, 2, 1, 1000);
  cam.position.set(0, 100, 0);
  cam.up.set(0, 0, -1); // north (-z) at the top of the screen
  cam.lookAt(0, 0, 0);
  cam.updateMatrixWorld();
  const at = new THREE.Vector3();
  near(screenRotation(cam, at, 0), 0);
  near(screenRotation(cam, at, 90), -Math.PI / 2); // east: right, clockwise
  near(screenRotation(cam, at, 270), Math.PI / 2); // west: left
  near(Math.abs(screenRotation(cam, at, 180)), Math.PI);
});

test("Locate me centres first, then turns the map with the phone, then goes back to north", () => {
  assert.deepEqual([locateTap(false, false), locateTap(false, true), locateTap(true, false), locateTap(true, true)], ["centre", "centre", "turn", "north"]);
});
