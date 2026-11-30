type P3 = [number, number, number];

export const DRONE_SPEED = 40; // m/s at start: crosses the main campus in under a minute; the wheel changes it
export const SLOW = 0.15; // Shift: 6 m/s at the start speed, slow enough to fly down a corridor

/** Camera move for the keys held (KeyboardEvent.code) over dt seconds: W/S along the view, A/D sideways, Space/E up, Q/C down.
 *  yaw and pitch as the camera's YXZ rotation (three.js looks down -z). */
export function droneStep(keys: Set<string>, yaw: number, pitch: number, dt: number, speed = DRONE_SPEED): P3 {
  const k = (...codes: string[]) => +codes.some((c) => keys.has(c));
  const f = k("KeyW", "ArrowUp") - k("KeyS", "ArrowDown");
  const r = k("KeyD", "ArrowRight") - k("KeyA", "ArrowLeft");
  const u = k("Space", "KeyE") - k("KeyQ", "KeyC");
  const v: P3 = [
    -Math.sin(yaw) * Math.cos(pitch) * f + Math.cos(yaw) * r,
    Math.sin(pitch) * f + u,
    -Math.cos(yaw) * Math.cos(pitch) * f - Math.sin(yaw) * r,
  ];
  const len = Math.hypot(...v);
  if (len < 1e-9) return [0, 0, 0];
  // unit direction, so diagonals are no faster than straight lines
  const s = (speed * (k("ShiftLeft", "ShiftRight") ? SLOW : 1) * dt) / len;
  return [v[0] * s, v[1] * s, v[2] * s];
}
