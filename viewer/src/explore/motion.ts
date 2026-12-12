export type Point = { x: number; z: number };
export type Start = Point & { bearing: number };
export interface World {
  move(x: number, z: number, dx: number, dz: number): Point;
  boom(x: number, z: number, dx: number, dz: number): number;
}

/** Walk through solids without changing speed or clipping the follow camera to walls. */
export const phase: World = {
  move: (x, z, dx, dz) => ({ x: x + dx, z: z + dz }),
  boom: () => 1,
};

export const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));
const ease = (a: number, b: number, rate: number, dt: number) => b + (a - b) * Math.exp(-rate * dt);

/** Metres, seconds. Yaw is a Three.js camera angle, zero looking north (-Z). */
export function player(at: Start) {
  return { x: at.x, z: at.z, yaw: -at.bearing, facing: -at.bearing, pitch: -0.14,
    vx: 0, vz: 0, speed: 0, lift: 0, vy: 0, zoom: 4.7, arm: 4.7 };
}
export type Player = ReturnType<typeof player>;
export const jump = (p: Player) => { if (p.lift === 0 && p.vy === 0) p.vy = 4.8; };

export function advance(p: Player, world: World, keys: Set<string>, stick: Point, dt: number, indoor: boolean) {
  const key = (code: string) => +keys.has(code);
  p.yaw += (key("ArrowLeft") - key("ArrowRight")) * 2.3 * dt;
  const a = key("KeyD") - key("KeyA") + stick.x;
  const f = key("KeyW") + key("ArrowUp") - key("KeyS") - key("ArrowDown") - stick.z;
  const rush = key("ShiftLeft") || key("ShiftRight") || Math.hypot(stick.x, stick.z) > 0.88;
  const v = (rush ? (indoor ? 3.6 : 6.2) : 2.3) / Math.max(1, Math.hypot(a, f));
  const s = Math.sin(p.yaw), c = Math.cos(p.yaw);
  p.vx = ease(p.vx, (a * c - f * s) * v, 16, dt);
  p.vz = ease(p.vz, (-a * s - f * c) * v, 16, dt);
  if (Math.hypot(p.vx, p.vz) < 0.01) p.vx = p.vz = 0;
  const next = world.move(p.x, p.z, p.vx * dt, p.vz * dt);
  const dx = next.x - p.x, dz = next.z - p.z;
  p.speed = dt ? Math.hypot(dx, dz) / dt : 0;
  if (p.speed > 0.05) {
    const d = Math.atan2(-dx, -dz) - p.facing;
    p.facing += ease(0, Math.atan2(Math.sin(d), Math.cos(d)), 16, dt);
  }
  p.x = next.x;
  p.z = next.z;
  p.lift = Math.max(0, p.lift + dt * (p.vy - 7 * dt));
  p.vy = p.lift > 0 ? p.vy - 14 * dt : 0;
}

/** Retract immediately in front of walls. Ease out when the obstruction passes.
 * In tight spots put the camera at eye level instead of inside the character. */
export function follow(p: Player, world: World, first: boolean, dt: number, indoor = false) {
  const back = p.zoom * Math.cos(p.pitch);
  const dx = back * Math.sin(p.yaw), dz = back * Math.cos(p.yaw);
  // Leave headroom below low ceilings, even at full zoom and the top of a jump.
  const ceiling = indoor && p.pitch < 0 ? 1.25 / -Math.sin(p.pitch) : Infinity;
  const limit = first ? 0 : Math.min(ceiling, p.zoom * world.boom(p.x, p.z, dx, dz));
  p.arm = Math.min(limit, ease(p.arm, limit, 9, dt));
  if (p.arm < 1.2) return { x: p.x, z: p.z, height: 1.62, visible: false };
  const f = p.arm / p.zoom;
  return { x: p.x + dx * f, z: p.z + dz * f, height: 1.68 - p.arm * Math.sin(p.pitch), visible: true };
}
