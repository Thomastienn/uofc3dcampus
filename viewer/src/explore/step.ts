import { Vector3, type PerspectiveCamera } from "three";
import type { Player, Point, Terrain, World } from "./motion";
import { clamp, tread } from "./motion.ts";
import type { CollisionWorld } from "./collision";
import { buildingAt } from "./places.ts";

/** Intersect the pointer ray with the local walking plane. Above the horizon, take one stride in that direction. */
export function aim(camera: PerspectiveCamera, floor: number, p: Point, u: number, v: number, indoor: boolean) {
  const scale = Math.tan(camera.fov * Math.PI / 360);
  const dir = new Vector3((2 * u - 1) * camera.aspect * scale, (1 - 2 * v) * scale, -1).applyQuaternion(camera.quaternion);
  const flat = Math.hypot(dir.x, dir.z) || 1;
  const d = dir.y < -0.001 ? (camera.position.y - floor) / -dir.y : 100 / flat;
  const dx = camera.position.x + dir.x * d - p.x, dz = camera.position.z + dir.z * d - p.z;
  const distance = Math.hypot(dx, dz) || 1;
  const k = clamp(distance, 0.4, indoor ? 6 : 12) / distance;
  return { x: dx * k, z: dz * k, reach: Math.min(85, distance) };
}

/** First roof along the tapped line of sight. Stop at unmapped buildings too, so taps never enter one behind them. */
export function along(grid: CollisionWorld["grid"], p: Point, delta: Point, reach: number) {
  const length = Math.hypot(delta.x, delta.z);
  if (!length) return;
  for (let d = 0; d <= reach; d += grid.step * 0.75) {
    const code = buildingAt(grid, { x: p.x + delta.x * d / length, z: p.z + delta.z * d / length });
    if (code) return code;
  }
}

/** A short camera glide, collision checked for the whole distance even when only one frame is rendered. */
export function glide(delta: Point, instant: boolean) {
  const started = performance.now();
  let prev = 0;
  return (p: Player, world: World, on?: Terrain) => {
    const t = instant ? 1 : clamp((performance.now() - started) / 410, 0, 1);
    const s = t * t * (3 - 2 * t);
    const dx = delta.x * (s - prev), dz = delta.z * (s - prev), n = on ? Math.ceil(Math.hypot(dx, dz) / 0.05) : 1;
    for (let i = 0; i < n; i++) {
      if (on) tread(p, world, dx / n, dz / n, on.ground);
      else ({ x: p.x, z: p.z } = world.move(p.x, p.z, dx, dz));
    }
    prev = s;
    return t < 1;
  };
}
