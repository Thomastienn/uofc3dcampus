import assert from "node:assert/strict";
import { test } from "node:test";

// a phone: how often it was asked for permission, and what listens to it now
let watches = 0, asked = 0;
const page = Object.assign(new EventTarget(), { hidden: false }), on = new Map<string, Set<unknown>>();
const permission = { requestPermission: async () => (asked++, "granted") };
Object.defineProperty(navigator, "geolocation", { configurable: true, value: { watchPosition: () => (watches++, 1), clearWatch: () => watches-- } });
Object.assign(globalThis, {
  document: page, isSecureContext: true, DeviceOrientationEvent: permission, DeviceMotionEvent: permission,
  addEventListener: (t: string, f: unknown) => (on.get(t) ?? on.set(t, new Set()).get(t)!).add(f),
  removeEventListener: (t: string, f: unknown) => on.get(t)?.delete(f),
});
const { checkSensors, pauseHidden, stopSensors } = await import("./sensors.ts"), { watchGps } = await import("./gps.ts");
const { watchHeading } = await import("./heading.ts"), { watchMotion } = await import("./motion.ts");
const listening = () => [watches, ...["deviceorientation", "deviceorientationabsolute", "devicemotion"].map((t) => on.get(t)?.size ?? 0)];
const show = (visible: boolean) => ((page.hidden = !visible), void page.dispatchEvent(new Event("visibilitychange")));
let need = false;
pauseHidden(() => need);
const OFF = [0, 0, 0, 0], ON = [1, 2, 1, 1]; // the motion listener reads the tilt too

test("a sensor no tap has started stays off when the page comes back", () => {
  show(false), show(true);
  assert.deepEqual(listening(), OFF);
});

test("all three pause on a hidden page and resume on their own, with no new permission", async () => {
  watchGps(() => {}), watchHeading(() => {}), await watchMotion(() => {});
  const taps = asked;
  assert.deepEqual(listening(), ON);
  show(false);
  assert.deepEqual(listening(), OFF);
  show(true);
  assert.deepEqual([listening(), asked], [ON, taps]);
});

test("they stay on while a hidden page needs them, until it no longer does", () => {
  need = true;
  show(false);
  assert.deepEqual(listening(), ON);
  need = false;
  checkSensors();
  assert.deepEqual(listening(), OFF);
  show(true);
  assert.deepEqual(listening(), ON);
});

test("turned off, all three stop and stay off until the next tap, on a hidden page too", async () => {
  stopSensors();
  assert.deepEqual(listening(), OFF);
  show(false), show(true);
  assert.deepEqual(listening(), OFF);
  watchGps(() => {}), watchHeading(() => {}), await watchMotion(() => {});
  assert.deepEqual(listening(), ON);
  show(false), stopSensors(), show(true);
  assert.deepEqual(listening(), OFF);
});
