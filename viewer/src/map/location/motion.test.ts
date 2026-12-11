import assert from "node:assert/strict";
import { test } from "node:test";
import { gravitySign, motionDetector, watchMotion, type Sample, type Vec } from "./motion.ts";

const G = 9.80665, HZ = 60;
/** The phone held tilted, so "up" is not a device axis: the detector must find it from gravity. */
const UP: Vec = [0.3, 0.55, Math.sqrt(1 - 0.3 ** 2 - 0.55 ** 2)];
const scale = (k: number): Vec => [UP[0] * k, UP[1] * k, UP[2] * k];

/** Deterministic noise in ±amp. */
let seed = 1;
const noise = (amp: number) => ((seed = (seed * 16807) % 2147483647) / 2147483647 - 0.5) * 2 * amp;

/** Samples for `seconds` of vertical acceleration vert(t) and yaw rate (deg/s) about up; offset is the sensor's bias. */
function trace(seconds: number, vert: (t: number) => number, yawRate: (t: number) => number = () => 0, withLinear = true, offset = 0.03) {
  const out: Sample[] = [];
  for (let i = 0; i < seconds * HZ; i++) {
    const t = i / HZ, v = vert(t) + offset + noise(0.05);
    const lin = scale(v);
    out.push({ t: 0, a: withLinear ? lin : null, ag: scale(G + v + (withLinear ? 0 : 0.08)), rot: scale(yawRate(t)) });
  }
  return out;
}
/** Jerk-limited lift profile: 0.5 s ramp to amax, hold, 0.5 s ramp down; cruise long enough to travel `meters`. */
function lift(meters: number, amax = 1) {
  const s = Math.sign(meters);
  const acc = (t: number) => (t < 0.5 ? (amax * t) / 0.5 : t < 1.5 ? amax : t < 2 ? (amax * (2 - t)) / 0.5 : 0);
  const vmax = amax * 1.5; // area of the pulse
  // distance of one 2 s pulse from rest, by summing the profile
  let d = 0, v = 0;
  for (let t = 0; t < 2; t += 1e-4) (v += acc(t) * 1e-4), (d += v * 1e-4);
  const cruise = (Math.abs(meters) - 2 * d) / vmax;
  return {
    seconds: 4 + cruise,
    vert: (t: number) => s * (t < 2 ? acc(t) : t < 2 + cruise ? 0 : -acc(t - 2 - cruise)),
  };
}
const still = (seconds: number) => trace(seconds, () => 0);
const walk = (t: number) => 2.5 * Math.sin(2 * Math.PI * 1.8 * t);

function run(...parts: Sample[][]) {
  const rides: number[] = [];
  let stairs = 0;
  const d = motionDetector({ ride: (m) => rides.push(m), stairs: () => stairs++ });
  let t = 0;
  for (const s of parts.flat()) d.sample({ ...s, t: (t += 1000 / HZ) });
  return { rides, stairs };
}

test("elevator up 2 floors (8 m) reads as one ride of about +8 m", () => {
  const l = lift(8);
  const r = run(still(4), trace(l.seconds, l.vert), still(3));
  assert.equal(r.rides.length, 1);
  assert.ok(Math.abs(r.rides[0] - 8) < 0.6, `ride ${r.rides[0]}`);
  assert.equal(r.stairs, 0);
});

test("elevator down 1 floor (4 m) reads as about -4 m", () => {
  const l = lift(-4);
  const r = run(still(4), trace(l.seconds, l.vert), still(3));
  assert.equal(r.rides.length, 1);
  assert.ok(Math.abs(r.rides[0] + 4) < 0.6, `ride ${r.rides[0]}`);
});

test("without the gravity-free reading (no gyroscope), a ride still reads from accelerationIncludingGravity", () => {
  const l = lift(12, 0.8);
  const r = run(trace(4, () => 0, undefined, false), trace(l.seconds, l.vert, undefined, false), trace(3, () => 0, undefined, false));
  assert.equal(r.rides.length, 1);
  assert.ok(Math.abs(r.rides[0] - 12) < 1, `ride ${r.rides[0]}`);
});

test("lifting the phone half a metre is not a ride", () => {
  const up = (t: number) => (t < 0.5 ? 2 : t < 1 ? -2 : 0); // 0.5 m up and stop
  assert.deepEqual(run(still(4), trace(3, up), still(3)).rides, []);
});

test("walking straight is neither a ride nor stairs", () => {
  assert.deepEqual(run(still(3), trace(20, walk), still(3)), { rides: [], stairs: 0 });
});

test("a flight of steps then a landing turn reads as stairs; a turn after a few steps does not", () => {
  // 7 s of steps (~12), then a 180° turn over 1.5 s while still walking, then 3 s more
  const turn = (from: number) => (t: number) => (t >= from && t < from + 1.5 ? 120 : 0);
  assert.equal(run(still(2), trace(11.5, walk, turn(7)), still(3)).stairs, 1);
  assert.equal(run(still(2), trace(5, walk, turn(1.5)), still(3)).stairs, 0);
});

test("watchMotion: granted listens, denied resolves false so tracking keeps the entry floor", async () => {
  let answer = "denied";
  const listeners: string[] = [];
  Object.assign(globalThis, { DeviceMotionEvent: { requestPermission: async () => answer }, addEventListener: (t: string) => listeners.push(t) });
  assert.equal(await watchMotion(() => {}), false);
  assert.deepEqual(listeners, []);
  answer = "granted";
  assert.equal(await watchMotion(() => {}), true);
  assert.deepEqual(listeners, ["deviceorientation", "devicemotion"]);
  assert.equal(await watchMotion(() => {}), true, "a second tap does not listen twice");
  assert.deepEqual(listeners, ["deviceorientation", "devicemotion"]);
});

test("each walking step is reported with the turn so far: a left turn adds, standing still reports none", () => {
  const steps: (number | null)[] = [];
  const d = motionDetector({ ride: () => {}, stairs: () => {}, step: (_t, yaw) => steps.push(yaw) });
  let t = 0;
  const feed = (ss: Sample[]) => ss.forEach((s) => d.sample({ ...s, t: (t += 1000 / HZ) }));
  feed(still(3));
  assert.equal(steps.length, 0);
  feed(trace(10, walk, (s) => (s >= 5 && s < 6 ? 90 : 0))); // 1.8 steps a second, a 90 degree left turn half way
  assert.ok(steps.length >= 15 && steps.length <= 18, `${steps.length} steps`);
  assert.ok(Math.abs(steps[2]!) < 3 && Math.abs(steps.at(-1)! - 90) < 3, `yaw ${steps[2]} to ${steps.at(-1)}`);
  const none: (number | null)[] = [];
  const g = motionDetector({ ride: () => {}, stairs: () => {}, step: (_t, yaw) => none.push(yaw) });
  trace(5, walk).forEach((s, i) => g.sample({ ...s, rot: null, t: (i * 1000) / HZ }));
  assert.ok(none.length > 5 && none.every((y) => y === null), "no gyro: steps without a turn");
});

test("gravitySign reads which way the browser sends gravity, only while the screen faces up enough to tell", () => {
  assert.equal(gravitySign(9.6, 20, -10), 1); // as the spec has it
  assert.equal(gravitySign(-9.6, 20, -10), -1); // iOS Safari
  assert.equal(gravitySign(-1.2, 85, 0), 0); // held upright: z says nothing
  assert.equal(gravitySign(-9.6, 170, 0), 0); // face down
});
