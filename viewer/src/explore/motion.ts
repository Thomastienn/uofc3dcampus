import { STEP, type Ground } from "./stairs/ground.ts";

export type Point = { x: number; z: number };
export type Start = Point & { bearing: number };
export interface World {
  move(x: number, z: number, dx: number, dz: number): Point;
  boom(x: number, z: number, dx: number, dz: number): number;
}

export const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));

/** Metres, seconds. Yaw is a Three.js camera angle, zero looking north (-Z): only the player turns it. `y`: what they stand on, or fall to, above the
 * floor walked, outdoors above the ground. `lift`: the feet above that, and `shift`: how much of it became `y` since the camera last asked.
 * `down`: on the way down a stair, and `back`: metres climbed or descended against that so far. */
export function player(at: Start) {
  return { x: at.x, z: at.z, y: 0, yaw: -at.bearing, pitch: -0.14, vx: 0, vz: 0, lift: 0, vy: 0, shift: 0, down: false, back: 0 };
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
/** 0.6 m up, 0.6 s in the air: with a step up (STEP) it gets one onto what is a metre high. */
export const jump = (p: Player) => { if (p.lift === 0 && p.vy === 0) p.vy = 4.1; };

/** What is walked on, where it is more than flat (stairs/ground.ts, or collision.ts outdoors). `dives`: whether the walker heads down where one stair goes up
 * and another down. `walled`: the walls of `World` hold at every height, not on the floor alone. */
export interface Terrain { ground: Ground; dives?(p: Player): boolean; walled?: boolean }

/** Metres per second, walking and sprinting. */
export const PACE = { indoors: [4.5, 8], outdoors: [6, 16], stairs: [3, 5] };
const SLICE = 1 / 120; // s, the longest step worked out at once
const START = 12, STOP = 16; // per second: how fast the walker takes up a speed, and loses it

/** Walk on by `dt` seconds: the same way at any frame rate. */
export function advance(p: Player, world: World, keys: Set<string>, stick: Point, dt: number, indoor: boolean, on?: Terrain) {
  const n = Math.max(1, Math.ceil(dt / SLICE - 1e-6));
  for (let i = 0; i < n; i++) slice(p, world, keys, stick, dt / n, indoor, on);
}

function slice(p: Player, world: World, keys: Set<string>, stick: Point, dt: number, indoor: boolean, on?: Terrain) {
  const key = (code: string) => +keys.has(code);
  p.yaw += (key("ArrowLeft") - key("ArrowRight")) * 2.3 * dt;
  const a = key("KeyD") - key("KeyA") + stick.x;
  const f = key("KeyW") + key("ArrowUp") - key("KeyS") - key("ArrowDown") - stick.z;
  const rush = key("ShiftLeft") || key("ShiftRight") || Math.hypot(stick.x, stick.z) > 0.88, size = Math.hypot(a, f);
  const s = Math.sin(p.yaw), c = Math.cos(p.yaw), k = 1 / Math.max(1, size);
  const ux = (a * c - f * s) * k, uz = (-a * s - f * c) * k;
  const v = PACE[!indoor ? "outdoors" : Math.abs(p.y) > 0.05 ? "stairs" : "indoors"][rush ? 1 : 0];
  // worked out exactly over the step, so that it does not depend on its length
  const rate = size ? START : STOP, left = Math.exp(-rate * dt), glide = (1 - left) / rate;
  const dx = ux * v * dt + (p.vx - ux * v) * glide, dz = uz * v * dt + (p.vz - uz * v) * glide;
  p.vx = ux * v + (p.vx - ux * v) * left;
  p.vz = uz * v + (p.vz - uz * v) * left;
  if (Math.hypot(p.vx, p.vz) < 0.01) p.vx = p.vz = 0;
  if (on) tread(p, world, dx, dz, on);
  else ({ x: p.x, z: p.z } = world.move(p.x, p.z, dx, dz));
  p.lift = Math.max(0, p.lift + dt * (p.vy - 7 * dt));
  p.vy = p.lift > 0 ? p.vy - 14 * dt : 0;
}

/** Move over a floor with stairs. A step with nothing to stand on slides along the edge, but in the air it goes on to whatever is within reach or below. */
export function tread(p: Player, world: World, dx: number, dz: number, { ground, dives, walled }: Terrain) {
  const far = Math.hypot(dx, dz) || 1, way = p.y ? p.down : !!dives?.(p), feet = p.y + p.lift;
  // on a stair its own edges hold the walker: the outer walls of the two floors do not match there
  const level = walled || p.y === 0 && ![0, AHEAD].some((d) => ground(p.x + dx * (1 + d / far), p.z + dz * (1 + d / far), 0, way));
  const step = (turn: number) => {
    const c = Math.cos(turn), s = Math.sin(turn), x = c * (dx * c - dz * s), z = c * (dx * s + dz * c);
    const at = level ? world.move(p.x, p.z, x, z) : { x: p.x + x, z: p.z + z }, y = ground(at.x, at.z, p.y, way);
    if (y != null || !p.lift) return { ...at, y };
    const over = world.move(p.x, p.z, x, z); // off a stair its edges hold nobody, the outer walls do
    for (let h = feet; h > feet - FALL; h -= STEP) {
      const y = ground(over.x, over.z, h);
      if (y != null) return { ...over, y };
    }
    return { ...at, y };
  };
  let to = step(0);
  if (to.y == null) {
    if (ground(p.x, p.z, p.y) == null) return void Object.assign(p, { x: to.x, z: to.z, y: 0 }); // set down where nothing holds: walk out of it
    for (let k = 1; k < 6 && to.y == null; k++) for (const sign of [1, -1]) {
      if ((to = step(sign * k * TILT)).y == null) continue;
      let shut = sign * (k - 1) * TILT, open = sign * k * TILT;
      for (let i = 0; i < 5; i++) {
        const mid = (shut + open) / 2, at = step(mid);
        if (at.y == null) shut = mid;
        else open = mid, to = at;
      }
      break;
    }
  }
  if (to.y == null) return;
  if (!p.y) p.down = to.y < 0, p.back = 0;
  else p.back = Math.max(0, p.back + (p.down ? to.y - p.y : p.y - to.y));
  if (p.back > BACK) p.down = !p.down, p.back = 0;
  if (p.lift || p.y - to.y > STEP) {
    const lift = Math.max(0, feet - to.y);
    if (to.y - p.y > STEP) p.vy = 0; // landed on it
    p.shift += p.lift - lift, p.lift = lift;
  }
  p.x = to.x, p.z = to.z, p.y = to.y;
}
const TILT = Math.PI / 12, FALL = 4; // m: a storey
const BACK = 0.3; // m up or down against the way so far before the walker counts as turned back: two flights that cross differ by less
const AHEAD = 0.3; // m before the first tread from which a stair counts as walked on
