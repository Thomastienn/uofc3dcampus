export type Point = { x: number; z: number };
export type Start = Point & { bearing: number };
export interface World {
  move(x: number, z: number, dx: number, dz: number): Point;
  boom(x: number, z: number, dx: number, dz: number): number;
}

/** Unrestricted displacement for keyboard, joystick and click-to-move. */
export const phase: World = {
  move: (x, z, dx, dz) => ({ x: x + dx, z: z + dz }),
  boom: () => 1,
};

export const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));
const ease = (a: number, b: number, rate: number, dt: number) => b + (a - b) * Math.exp(-rate * dt);

/** Metres, seconds. Yaw is a Three.js camera angle, zero looking north (-Z). */
export function player(at: Start) {
  return { x: at.x, z: at.z, yaw: -at.bearing, pitch: -0.14, vx: 0, vz: 0, lift: 0, vy: 0 };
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
  p.x = next.x;
  p.z = next.z;
  p.lift = Math.max(0, p.lift + dt * (p.vy - 7 * dt));
  p.vy = p.lift > 0 ? p.vy - 14 * dt : 0;
}
