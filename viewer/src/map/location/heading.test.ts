import assert from "node:assert/strict";
import { test, type TestContext } from "node:test";
import * as THREE from "three";
import { flat, flatten } from "../../camera/flat.ts";
import { headingOf, locateTap, screenRotation, sizeSprite, steady } from "./heading.ts";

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

/** Sends steady() a reading a frame for `ms`, on a mocked clock; what it passes on, each with its time. */
function phone(t: TestContext) {
  let now = 0;
  t.mock.method(performance, "now", () => now);
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const seen: { deg: number; at: number }[] = [], s = steady((deg) => seen.push({ deg, at: now }), 100);
  const hold = (ms: number, deg: (ms: number) => number | null) => {
    for (let i = 0; i < ms; i += 16) {
      const d = deg(i);
      if (d !== null) s.read(((d % 360) + 360) % 360);
      now += 16;
      t.mock.timers.tick(16);
    }
  };
  return { seen, hold, s };
}

test("steady: a phone held still passes on its first heading only, though the compass wobbles, over north too", (t) => {
  const { seen, hold } = phone(t);
  hold(5000, (ms) => 1 + 2 * Math.sin(ms / 12));
  assert.equal(seen.length, 1);
});

test("steady: a real turn is followed at most ten times a second and ends where the phone ends up, then is quiet again", (t) => {
  const { seen, hold } = phone(t);
  hold(1000, () => 300);
  hold(1000, (ms) => 300 + 0.11 * ms); // past north, to 50
  hold(200, () => 50);
  assert.ok(seen.length > 8, `${seen.length} headings`);
  assert.ok(seen.every((x, i) => !i || x.at - seen[i - 1].at >= 96), "a gap between two");
  assert.ok(Math.abs(seen.at(-1)!.deg - 50) < 1, `ends at ${seen.at(-1)!.deg}`);
  hold(2000, () => null);
  const n = seen.length;
  hold(5000, (ms) => 50 + 2 * Math.sin(ms / 12));
  assert.equal(seen.length, n);
});

test("steady: a turn whose last reading comes too soon after the one before still ends there", (t) => {
  const { seen, hold, s } = phone(t);
  s.read(10);
  hold(200, () => null);
  s.read(40);
  hold(16, () => null);
  s.read(43); // then silence: some browsers send a reading only when it changes
  hold(1500, () => null);
  assert.equal(seen.at(-1)!.deg, 43);
  s.reset();
  s.read(44);
  assert.equal(seen.at(-1)!.deg, 44); // after a reset any reading counts
});

test("sizeSprite: the dot takes as much of the flat 2D map as of the 3D one, near or far", () => {
  const share = (t: number, high: number) => {
    const cam = new THREE.PerspectiveCamera(45, 1, 1, 5000), dot = new THREE.Sprite();
    cam.position.set(0, high, 0);
    cam.up.set(0, 0, -1);
    cam.lookAt(0, 0, 0);
    cam.updateMatrixWorld();
    Object.assign(flat, { t, d: high });
    flatten(cam);
    dot.updateMatrixWorld();
    sizeSprite(dot, cam, 0.018);
    flat.t = 0;
    const e = cam.projectionMatrix.elements;
    return (dot.scale.x * e[5]) / (t ? high : 1); // three scales by the depth itself in a perspective view
  };
  near(share(1, 200), share(0, 200));
  near(share(1, 2000), share(0, 2000));
  near(share(0.5, 200), share(0, 200));
});
