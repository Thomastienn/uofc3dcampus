// The app's orbit view (orbit.js), free flight, and the five still cameras (position, look-at, focal length on a 36 mm wide sensor), plus street level.
import * as THREE from "three";
import { makeOrbit, readCam } from "./orbit.js";

export const CAMS = {
  hero: [[1080, -900, 330], [-250, 130, 0], 32],
  quad: [[330, -420, 170], [60, 20, 12], 35],
  oval: [[-820, -560, 230], [-330, -60, 5], 35],
  downtown: [[-1050, 1150, 430], [700, -900, 20], 40],
  rockies: [[1500, 60, 330], [-600, -40, 60], 50],
  drone: [[270, -120, 36], [70, 80, 8], 28],
  plaza: [[164, 40, 1.6], [80, 92, 16], 24],
  lot: [[33, -402, -5.2], [-1, -352, -2.2], 26],
  street: [[-304, 199, 4.3], [-330, 145, 9.3], 26],
  lawn: [[278, -6, -0.1], [231, 31, 3.9], 26],
};

export function makeControls(camera, el, heights) {
  const orbit = makeOrbit(camera, el, heights);
  const keys = new Set(), move = new THREE.Vector3(), at = new THREE.Vector3();
  let speed = 60, yaw = 0, pitch = 0, focal = 32;
  const aim = () => camera.lookAt(at.set(Math.cos(yaw) * Math.cos(pitch), Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch)).add(camera.position));
  const lens = () => {
    camera.fov = orbit.on ? 45 : (Math.atan(18 / focal / camera.aspect) * 360) / Math.PI; // 45: the app's lens
    camera.updateProjectionMatrix();
  };
  const put = (p, t, f) => {
    orbit.off();
    camera.position.set(...p);
    at.set(...t).sub(camera.position).normalize();
    yaw = Math.atan2(at.y, at.x);
    pitch = Math.asin(at.z);
    focal = f;
    aim();
    lens();
  };
  const go = (n) => put(...CAMS[n]);
  /** The view of a #cam link, or the one the app opens with. */
  const orbitAt = (v) => {
    orbit.view(v);
    lens();
  };
  const swap = () => {
    if (orbit.on) return put(camera.position.toArray(), camera.getWorldDirection(new THREE.Vector3()).add(camera.position).toArray(), 18 / camera.aspect / Math.tan(Math.PI / 8));
    orbit.take();
    lens();
  };
  addEventListener("hashchange", () => readCam(location.hash) && orbitAt(readCam(location.hash)));
  addEventListener("keydown", (e) => {
    keys.add(e.code);
    const n = Object.keys(CAMS)[e.key === "0" ? 9 : +e.key - 1];
    if (n) go(n);
    if (e.code === "KeyO" && !e.repeat) swap();
  });
  addEventListener("keyup", (e) => keys.delete(e.code));
  addEventListener("blur", () => keys.clear());
  el.addEventListener("pointerdown", (e) => el.setPointerCapture(e.pointerId));
  el.addEventListener("pointermove", (e) => {
    if (!e.buttons || orbit.on) return;
    yaw += e.movementX * 0.0022;
    pitch = Math.max(-1.55, Math.min(1.55, pitch + e.movementY * 0.0022));
    aim();
  });
  el.addEventListener("wheel", (e) => orbit.on || (speed = Math.max(2, Math.min(2000, speed * (e.deltaY < 0 ? 1.2 : 1 / 1.2)))), { passive: true });
  const axis = (a, b) => (keys.has(a) ? 1 : 0) - (keys.has(b) ? 1 : 0);
  function update(dt) {
    move.set(axis("KeyD", "KeyA"), axis("KeyE", "KeyQ"), axis("KeyS", "KeyW"));
    if (orbit.on || !move.lengthSq()) return;
    move.normalize().multiplyScalar(speed * dt * (keys.has("ShiftLeft") ? 4 : 1)).applyQuaternion(camera.quaternion);
    camera.position.add(move);
  }
  return { go, put, lens, update, orbitAt, swap, orbit };
}
