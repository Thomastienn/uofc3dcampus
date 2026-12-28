// Elevator rides, stair-like walking and single steps from DeviceMotion samples, for floorTrack.ts and reckon.ts. The detector is pure;
// watchMotion() is the browser side (permission and the devicemotion listener).
// Evidence: docs/research/floor-detection.md (elevators ~97% / 94% from the accelerometer; stair direction 44–61%).

import { sensor } from "./sensors.ts";

export type Vec = [number, number, number];
/** One devicemotion event: t ms; a and ag m/s² in the device frame (a without gravity, ag with it); rot deg/s about the device x, y, z axes. */
export interface Sample {
  t: number;
  a: Vec | null;
  ag: Vec | null;
  rot: Vec | null;
}

const G = 9.80665;
const STEP_STD = 0.8; // m/s²: walking shakes the phone ~1.5–3 m/s² (std) vertically; still or riding stays well under
const STEP_PEAK = 1.5; // m/s² over the mean: one heel strike
const STEP_GAP_MS = 300; // steps are at most ~3 a second
const BOUT_GAP_MS = 2000; // a pause this long ends a walking bout
const STAIR_STEPS = 8; // steps before the turn: a flight is ~10–12 risers; fewer is a corridor corner
const TURN_DEG = 150; // a switchback landing turns the walker ~180°
const TURN_MS = 3000; // ...in 1–3 s
const RIDE_A = 0.25; // m/s²: elevator starts and stops are ~0.5–1.5 m/s²; a still phone's noise ~0.05
const QUIET_A = 0.1; // m/s²: the car has stopped
const QUIET_MS = 1000;
const PRE_MS = 1000; // samples before the start trigger, replayed so the first part of the speed-up counts
const RIDE_MIN_MS = 3000; // lifting the phone or sitting down is over in 1–2 s
const RIDE_MIN_M = 2; // half a storey
const RIDE_MAX_MS = 90_000;

const dot = (a: Vec, b: Vec) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
/** First-order low-pass step with time constant tau seconds. */
const lp = (y: number, x: number, dt: number, tau: number) => y + (x - y) * (1 - Math.exp(-dt / tau));

/** step: one walking step, with the gyro turn so far (degrees, counter-clockwise seen from above; null without a gyro). */
export function motionDetector(on: { ride(meters: number): void; stairs(): void; step?(t: number, yaw: number | null): void }) {
  let prev: number | null = null;
  /** Low-passed accelerationIncludingGravity: points up whichever way the phone is held. Its direction is all we use, so a
   *  vertical elevator push (which only changes its length) does not bend it. */
  let g: Vec | null = null;
  let mean = 0, vari = 0, bias = 0, vs = 0;
  let lastWalk = -Infinity, lastStep = -Infinity, armed = true, yaw = 0;
  /** Step times in this walking bout. */
  let steps: number[] = [];
  let turns: [number, number][] = [];
  let pre: [number, number][] = [];
  let ride: { start: number; sign: number; vel: number; disp: number; opposite: boolean; quiet: number | null } | null = null;

  function end(t: number) {
    const r = ride!, T = (t - r.start) / 1000;
    ride = null;
    // the car is still at both ends, so speed left over at the end is drift: take it as a constant bias (zero-velocity update)
    const d = r.disp - 0.5 * r.vel * T;
    if (T * 1000 >= RIDE_MIN_MS && Math.abs(d) >= RIDE_MIN_M) on.ride(d);
  }

  return {
    sample(s: Sample) {
      if (!s.ag) return;
      const dt = prev === null ? 0 : Math.min((s.t - prev) / 1000, 0.2); // a stalled page must not integrate a jump
      prev = s.t;
      if (!g) g = [...s.ag];
      else for (let i = 0; i < 3; i++) g[i] = lp(g[i], s.ag[i], dt, 1);
      const n = Math.hypot(...g) || 1, up: Vec = [g[0] / n, g[1] / n, g[2] / n];
      // vertical acceleration, up positive; without the OS's gravity-free reading, the fixed g leaves a bias removed below
      const v = s.a ? dot(s.a, up) : dot(s.ag, up) - G;

      mean = lp(mean, v, dt, 0.5);
      vari = lp(vari, (v - mean) ** 2, dt, 0.5);
      const walking = Math.sqrt(vari) > STEP_STD;
      if (walking) lastWalk = s.t;

      // stairs: steps and a landing turn (gyro about the up axis) in one walking bout
      if (s.t - lastWalk > BOUT_GAP_MS) (steps = []), (turns = []);
      const step = v - mean > STEP_PEAK && armed && s.t - lastStep >= STEP_GAP_MS;
      if (step) (armed = false), (lastStep = s.t), walking && steps.push(s.t);
      else if (v < mean) armed = true;
      if (s.rot) yaw += dot(s.rot, up) * dt;
      if (step && walking) on.step?.(s.t, s.rot ? yaw : null);
      if (s.rot) {
        turns.push([s.t, yaw]);
        while (turns[0][0] < s.t - TURN_MS) turns.shift();
        const ys = turns.map((x) => x[1]);
        const before = steps.filter((x) => x < turns[0][0]).length;
        if (before >= STAIR_STEPS && Math.max(...ys) - Math.min(...ys) >= TURN_DEG) (on.stairs(), (steps = []), (turns = [[s.t, yaw]]));
      }

      // elevator: a push one way, a quiet cruise, a push the other way, all without steps; integrate it twice
      const c = v - bias;
      vs = lp(vs, c, dt, 0.2); // smooths hand tremor
      if (!ride) {
        pre.push([dt, c]);
        while (pre.length > 1 && pre.reduce((t, x) => t + x[0], 0) > PRE_MS / 1000) pre.shift();
        if (walking || s.t - lastWalk < QUIET_MS) return;
        if (Math.abs(vs) <= RIDE_A) return void (bias = lp(bias, v, dt, 3)); // the sensor's offset, learnt while still
        ride = { start: s.t - PRE_MS, sign: Math.sign(vs), vel: 0, disp: 0, opposite: false, quiet: null };
        for (const [d, x] of pre) (ride.vel += x * d), (ride.disp += ride.vel * d);
        pre = [];
        return;
      }
      ride.vel += c * dt;
      ride.disp += ride.vel * dt;
      if (walking) return ride.opposite ? end(s.t) : void (ride = null); // walked out, or it was never a ride
      if (Math.sign(vs) === -ride.sign && Math.abs(vs) > RIDE_A) (ride.opposite = true), (ride.quiet = null);
      else if (ride.opposite && Math.abs(vs) < QUIET_A) {
        ride.quiet ??= s.t;
        if (s.t - ride.quiet >= QUIET_MS) return end(s.t);
      } else ride.quiet = null;
      if (s.t - ride.start > RIDE_MAX_MS) ride = null;
    },
  };
}

type Xyz = { x: number | null; y: number | null; z: number | null } | null;
const vec = (p: Xyz): Vec | null => (p && p.x !== null && p.y !== null && p.z !== null ? [p.x, p.y, p.z] : null);

/** Which way accelerationIncludingGravity points for the tilt angles beta and gamma (deviceorientation): 1 as the spec
 *  has it (up: +9.8 on z with the screen facing up), -1 the other way round (iOS Safari, reported since 2014), 0 when the
 *  phone is too upright to tell. */
export const gravitySign = (agZ: number, beta: number, gamma: number) =>
  Math.abs(beta) < 60 && Math.abs(gamma) < 60 && Math.abs(agZ) > 3 ? Math.sign(agZ) : 0;

let send = (_s: Sample) => {};
const motion = sensor(() => {
  let sign = 1, agZ = 0;
  const flip = (v: Vec | null): Vec | null => (v && sign < 0 ? [-v[0], -v[1], -v[2]] : v);
  // not taken from the browser's name: measured against the tilt angles, which every browser sends the same way
  const tilt = (e: DeviceOrientationEvent) => {
    if (e.beta !== null && e.gamma !== null) sign = gravitySign(agZ, e.beta, e.gamma) || sign;
  };
  const move = (e: DeviceMotionEvent) => {
    const r = e.rotationRate;
    // rotationRate alpha, beta, gamma turn about the device z, x, y axes
    const rot = r && r.alpha !== null && r.beta !== null && r.gamma !== null ? ([r.beta, r.gamma, r.alpha] as Vec) : null;
    agZ = e.accelerationIncludingGravity?.z ?? 0;
    send({ t: e.timeStamp, a: flip(vec(e.acceleration)), ag: flip(vec(e.accelerationIncludingGravity)), rot });
  };
  addEventListener("deviceorientation", tilt);
  addEventListener("devicemotion", move);
  return () => (removeEventListener("deviceorientation", tilt), removeEventListener("devicemotion", move));
});
/** Start devicemotion samples (call from a tap: iOS asks for permission). Resolves false when denied or unsupported;
 *  the tracker then keeps the entry floor and never moves it. Samples are sent with gravity pointing up as the spec
 *  has it, so a turn's sign (the detector's yaw) is the same on every phone. */
export function watchMotion(on: (s: Sample) => void): Promise<boolean> {
  if (motion.started()) return Promise.resolve(true);
  if (typeof DeviceMotionEvent === "undefined") return Promise.resolve(false);
  const listen = () => ((send = on), motion.start(), true);
  const D = DeviceMotionEvent as unknown as { requestPermission?: () => Promise<string> };
  if (!D.requestPermission) return Promise.resolve(listen());
  return D.requestPermission().then((s) => s === "granted" && listen(), () => false);
}
