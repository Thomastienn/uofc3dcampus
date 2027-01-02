import type { Climb, Lead } from "./stairs/guide";
import type { Ground } from "./stairs/ground";

export type Point = { x: number; z: number };
export type Start = Point & { bearing: number };
export interface World {
  move(x: number, z: number, dx: number, dz: number): Point;
  boom(x: number, z: number, dx: number, dz: number): number;
}

export const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));

/** Metres, seconds. Yaw is a Three.js camera angle, zero looking north (-Z). `y`: the feet above the floor walked, 0 outdoors.
 * `climb`: the stair being followed. `hand`: radians just turned by hand, which fade: someone looking round is not turned. */
export function player(at: Start) {
  return { x: at.x, z: at.z, y: 0, yaw: -at.bearing, pitch: -0.14, vx: 0, vz: 0, lift: 0, vy: 0, climb: null as Climb | null, hand: 0 };
}
export type Player = ReturnType<typeof player>;
/** Walk straight to a spot, no walls checked, at no less than walking pace. True once there. */
export function stride(p: Player, to: Point, dt: number) {
  const dx = to.x - p.x, dz = to.z - p.z, l = Math.hypot(dx, dz), d = Math.max(2.3, Math.hypot(p.vx, p.vz)) * dt;
  const k = l > d ? d / l : 1;
  p.x += k * dx;
  p.z += k * dz;
  return k === 1;
}
/** 0.6 m up, 0.6 s in the air. */
export const jump = (p: Player) => { if (p.lift === 0 && p.vy === 0) p.vy = 4.1; };

/** The floor walked, where it is more than flat (stairs/ground.ts), and what leads along its stairs (stairs/guide.ts). */
export interface Terrain { ground: Ground; lead(p: Player, ux: number, uz: number, last: Climb | null): Lead | null }

/** Metres per second, walking and sprinting. */
export const PACE = { indoors: [4.5, 8], outdoors: [6, 16], stairs: [3, 5] };
/** How far the stick is pushed, of 1, for the walker to run. */
export const RUN = 0.88;
const SLICE = 1 / 120; // s, the longest step worked out at once
const START = 12, STOP = 16; // per second: how fast the walker takes up a speed, and loses it
const HAND = 0.2, TURN = 4; // radians by hand that stop the turning on a stair, and how fast it turns at most

/** Walk on by `dt` seconds: the same way at any frame rate. */
export function advance(p: Player, world: World, keys: Set<string>, stick: Point, dt: number, indoor: boolean, on?: Terrain) {
  const n = Math.max(1, Math.ceil(dt / SLICE - 1e-6));
  for (let i = 0; i < n; i++) slice(p, world, keys, stick, dt / n, indoor, on);
}

function slice(p: Player, world: World, keys: Set<string>, stick: Point, dt: number, indoor: boolean, on?: Terrain) {
  const key = (code: string) => +keys.has(code);
  const turned = (key("ArrowLeft") - key("ArrowRight")) * 2.3 * dt;
  p.yaw += turned;
  p.hand += Math.abs(turned);
  const a = key("KeyD") - key("KeyA") + stick.x;
  const f = key("KeyW") + key("ArrowUp") - key("KeyS") - key("ArrowDown") - stick.z;
  const rush = key("ShiftLeft") || key("ShiftRight") || Math.hypot(stick.x, stick.z) > RUN, size = Math.hypot(a, f);
  const s = Math.sin(p.yaw), c = Math.cos(p.yaw), k = 1 / Math.max(1, size);
  let ux = (a * c - f * s) * k, uz = (-a * s - f * c) * k;
  p.hand *= Math.exp(-3 * dt);
  const led = on && Math.abs(f) > 1.3 * Math.abs(a) ? on.lead(p, ux * Math.max(1, 1 / size), uz * Math.max(1, 1 / size), p.hand > HAND ? null : p.climb) : null;
  p.climb = led?.climb ?? null;
  if (led) {
    const l = Math.hypot(ux, uz);
    ux = led.dx * l, uz = led.dz * l;
    if (f > 0 && p.hand < HAND) {
      const off = Math.atan2(p.x - led.look.x, p.z - led.look.z) - p.yaw, turn = Math.atan2(Math.sin(off), Math.cos(off));
      p.yaw += clamp(turn * 6, -TURN, TURN) * dt;
    }
  }
  const v = PACE[led || Math.abs(p.y) > 0.05 ? "stairs" : indoor ? "indoors" : "outdoors"][rush ? 1 : 0];
  // worked out exactly over the step, so that it does not depend on its length
  const rate = size ? START : STOP, left = Math.exp(-rate * dt), glide = (1 - left) / rate;
  const dx = ux * v * dt + (p.vx - ux * v) * glide, dz = uz * v * dt + (p.vz - uz * v) * glide;
  p.vx = ux * v + (p.vx - ux * v) * left;
  p.vz = uz * v + (p.vz - uz * v) * left;
  if (Math.hypot(p.vx, p.vz) < 0.01) p.vx = p.vz = 0;
  if (on) tread(p, world, dx, dz, on.ground);
  else ({ x: p.x, z: p.z } = world.move(p.x, p.z, dx, dz));
  p.lift = Math.max(0, p.lift + dt * (p.vy - 7 * dt));
  p.vy = p.lift > 0 ? p.vy - 14 * dt : 0;
}

/** Move over a floor with stairs. A step with nothing to stand on slides along the edge. */
export function tread(p: Player, world: World, dx: number, dz: number, ground: Ground) {
  // on a stair its own edges hold the walker: the outer walls of the two floors do not match there
  const level = p.y === 0 && !p.climb?.into;
  const next = (turn: number) => {
    const c = Math.cos(turn), s = Math.sin(turn), x = c * (dx * c - dz * s), z = c * (dx * s + dz * c);
    const at = level ? world.move(p.x, p.z, x, z) : { x: p.x + x, z: p.z + z };
    return { ...at, y: ground(at.x, at.z, p.y, p.climb?.way === -1) };
  };
  let to = next(0);
  if (to.y == null) {
    if (ground(p.x, p.z, p.y) == null) return void Object.assign(p, { x: to.x, z: to.z, y: 0 }); // set down where nothing holds: walk out of it
    for (let k = 1; k < 6 && to.y == null; k++) for (const sign of [1, -1]) {
      if ((to = next(sign * k * TILT)).y == null) continue;
      let shut = sign * (k - 1) * TILT, open = sign * k * TILT;
      for (let i = 0; i < 5; i++) {
        const mid = (shut + open) / 2, at = next(mid);
        if (at.y == null) shut = mid;
        else open = mid, to = at;
      }
      break;
    }
  }
  if (to.y != null) p.x = to.x, p.z = to.z, p.y = to.y;
}
const TILT = Math.PI / 12;
