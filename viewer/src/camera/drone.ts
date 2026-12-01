import * as THREE from "three";
import type { ModeHandler } from "./camera.ts";

type P3 = [number, number, number];

export const DRONE_SPEED = 40; // m/s: crosses the main campus in under a minute
export const SLOW = 0.15; // Shift: 6 m/s, slow enough to fly down a corridor

/** Camera move for the keys held (KeyboardEvent.code) over dt seconds: W/S along the view, A/D sideways, Space/E up, Q/C down.
 *  yaw and pitch as the camera's YXZ rotation (three.js looks down -z). */
export function droneStep(keys: Set<string>, yaw: number, pitch: number, dt: number): P3 {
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
  const s = (DRONE_SPEED * (k("ShiftLeft", "ShiftRight") ? SLOW : 1) * dt) / len;
  return [v[0] * s, v[1] * s, v[2] * s];
}

/** Drone view: fly the camera freely with the keyboard, right-drag to look, the wheel jumps along the view. `moved`: the camera moved. */
export function droneView(camera: THREE.PerspectiveCamera, moved: () => void): ModeHandler {
  /** Look angles (YXZ) and the keys held down (KeyboardEvent.code), read every frame. */
  let yaw = 0, pitch = 0;
  const held = new Set<string>();
  /** A look() easing the drone to a spot. */
  let glide: { t0: number; ms: number; p0: THREE.Vector3; p1: THREE.Vector3 } | null = null;
  const ahead = new THREE.Vector3();
  return {
    enter() {
      const e = new THREE.Euler().setFromQuaternion(camera.quaternion, "YXZ");
      [yaw, pitch, glide] = [e.y, e.x, null];
      held.clear();
    },
    leave: () => held.clear(),
    frame(dt) {
      if (glide) {
        const t = Math.min(1, (performance.now() - glide.t0) / glide.ms);
        camera.position.lerpVectors(glide.p0, glide.p1, t * t * (3 - 2 * t));
        if (t === 1) glide = null;
        return moved();
      }
      const [dx, dy, dz] = droneStep(held, yaw, pitch, dt);
      if (!dx && !dy && !dz) return;
      camera.position.x += dx;
      camera.position.y += dy;
      camera.position.z += dz;
      moved();
    },
    turn(dx, dy) {
      yaw -= dx;
      pitch = THREE.MathUtils.clamp(pitch - dy, -1.5, 1.5);
      camera.rotation.set(pitch, yaw, 0, "YXZ");
      moved();
    },
    // like Roblox Studio: 25 m a notch (deltaY 100), wheel up forward; the key speed stays the same
    wheel(e) {
      camera.position.addScaledVector(camera.getWorldDirection(ahead), -e.deltaY * 0.25);
      moved();
    },
    key(e) {
      if (e.type === "keyup") held.delete(e.code);
      else held.add(e.code);
      // keydown: no button press or page scroll; keyup: buttons fire on Space keyup, so the focused "Land" would land
      if (e.code === "Space" || (e.type === "keydown" && e.code.startsWith("Arrow"))) e.preventDefault();
    },
    blur: () => held.clear(), // keyup is lost while the window is not focused
    look(pos, ms) {
      if (ms) glide = { t0: performance.now(), ms, p0: camera.position.clone(), p1: pos };
      else camera.position.copy(pos);
    },
  };
}
