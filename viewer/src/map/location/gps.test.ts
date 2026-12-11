import assert from "node:assert/strict";
import { test } from "node:test";
import { campusBox, fakeFix, gpsError, inBox, located, onLocated, onPosition, position, reckoned, toPosition, watchGps, watching } from "./gps.ts";
import { latLonToWorld } from "../../campus/model.ts";

const coords = (latitude: number, longitude: number) => ({ latitude, longitude, accuracy: 8, altitude: null, altitudeAccuracy: null });

test("toPosition keeps the raw values and adds world metres from latLonToWorld", () => {
  const p = toPosition({ ...coords(51.0775, -114.1305), altitude: 1110, altitudeAccuracy: 4, speed: 1.3 }, 123);
  const [x, z] = latLonToWorld(51.0775, -114.1305);
  assert.deepEqual(p, { lat: 51.0775, lon: -114.1305, x, z, accuracy: 8, altitude: 1110, altitudeAccuracy: 4, floorLevel: null, speed: 1.3, heading: null, timestamp: 123 });
});

test("campusBox pads the building centres; inBox tells on campus from off", () => {
  const b = campusBox([[-100, 50], [200, -300]], 300);
  assert.deepEqual(b, [-400, -600, 500, 350]);
  assert.ok(inBox(b, 0, 0));
  assert.ok(inBox(b, 500, 350));
  assert.ok(!inBox(b, 501, 0));
  const downtown = latLonToWorld(51.0447, -114.0719); // ~6 km away
  assert.ok(!inBox(b, ...downtown));
});

test("gpsError has a plain message for every code", () => {
  assert.match(gpsError(1), /blocked/);
  assert.match(gpsError(2), /not available/);
  assert.match(gpsError(3), /too long/);
});

test("watchGps reports fixes, and a denial ends the watch so a later tap asks again", () => {
  let ok: PositionCallback = () => {}, fail: PositionErrorCallback = () => {}, cleared = -1, starts = 0;
  Object.assign(globalThis, { isSecureContext: true });
  Object.defineProperty(navigator, "geolocation", {
    configurable: true,
    value: { watchPosition: (a: PositionCallback, b: PositionErrorCallback) => ((ok = a), (fail = b), ++starts), clearWatch: (id: number) => (cleared = id) },
  });
  const errors: string[] = [], seen: number[] = [];
  const off = onPosition((p) => seen.push(p.accuracy));
  watchGps((m) => errors.push(m));
  watchGps((m) => errors.push(m)); // second tap: still the one watch
  assert.equal(starts, 1);
  ok({ coords: coords(51.078, -114.13), timestamp: 5 } as unknown as GeolocationPosition);
  assert.deepEqual(seen, [8]);
  assert.equal(position()?.timestamp, 5);
  fail({ code: 1 } as GeolocationPositionError);
  assert.equal(cleared, 1);
  assert.ok(!watching());
  assert.deepEqual(errors, [gpsError(1)]);
  off();
});

test("fakeFix sends a fix at world x, z, counts as watching, and drops real fixes after", () => {
  let ok: PositionCallback = () => {};
  Object.defineProperty(navigator, "geolocation", {
    configurable: true,
    value: { watchPosition: (a: PositionCallback) => ((ok = a), 7), clearWatch: () => {} },
  });
  watchGps(() => {});
  const seen: [number, number][] = [];
  const off = onPosition((p) => seen.push([p.x, p.z]));
  fakeFix(120, -80);
  const p = position()!;
  assert.ok(Math.abs(p.x - 120) < 1e-6 && Math.abs(p.z + 80) < 1e-6);
  assert.deepEqual(latLonToWorld(p.lat, p.lon).map((v) => Math.round(v)), [120, -80]); // lat/lon match x, z
  assert.ok(watching());
  ok({ coords: coords(51.0447, -114.0719), timestamp: 9 } as unknown as GeolocationPosition);
  assert.equal(seen.length, 1);
  assert.equal(position(), p);
  off();
});

test("a reckoned spot stands in for the fix until it is dropped; raw listeners still get every fix", () => {
  const raw: number[] = [], best: [number, number, boolean][] = [];
  const offs = [onPosition((p) => raw.push(p.x)), onLocated((p) => best.push([Math.round(p.x), p.accuracy, !!p.reckoned]))];
  fakeFix(100, 50, null, 30);
  reckoned({ x: 110, z: 55, accuracy: 3 });
  assert.equal(located()!.reckoned, true);
  assert.deepEqual(latLonToWorld(located()!.lat, located()!.lon).map((v) => Math.round(v)), [110, 55]);
  fakeFix(140, 50, null, 30); // an indoor fix 30 m off: the spot stays
  assert.equal(Math.round(position()!.x), 140);
  reckoned(null);
  assert.deepEqual(raw.map(Math.round), [100, 140]);
  assert.deepEqual(best, [[100, 30, false], [110, 3, true], [110, 3, true], [140, 30, false]]);
  offs.forEach((f) => f());
});
