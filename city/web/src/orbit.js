// The app's map camera: same three.js controls, tilt limit, 45 degree lens and #cam=x,z,dist,pitch,bearing links, so one hash shows the same view in both.
import * as THREE from "three";
import { MapControls } from "three/addons/controls/MapControls.js";

const RAD = Math.PI / 180;
// App metres (x east, z south, flat map about 51.078 N) to this city's (x east, y north, transverse Mercator about 51.0783 N). Fitted, under 0.5 m off within 1.5 km.
const KX = 1.0031533, KY = 1.0004918, SHIFT = -33.289;
export const toCity = (x, z) => [x * KX, -z * KY + SHIFT];
export const toApp = (x, y) => [x / KX, (SHIFT - y) / KY];
/** toCity as a matrix, by columns; height: what to add to an app height for this city's z. */
export const appMatrix = (height) => [KX, 0, 0, 0, 0, 0, 1, 0, 0, -KY, 0, 0, 0, SHIFT, height, 1];
/** The view the app opens with. */
const OPENING = [0, 0, 664, 52.1, 0];

/** [x, z, dist, pitch, bearing] from a location hash, null when missing or not numbers. Pitch and bearing may be left off, as in the app. */
export function readCam(hash) {
  const v = new URLSearchParams(hash.replace(/^#/, "")).get("cam")?.split(",").map(Number) ?? [];
  if (v.length < 3 || v.length > 5 || !v.every(Number.isFinite) || v[2] <= 0) return null;
  const [x, z, dist, pitch = 52, bearing = 0] = v;
  return [x, z, dist, pitch, bearing];
}
/** Camera offset from its target, z up. */
export function offset(dist, pitch, bearing) {
  const h = dist * Math.cos(pitch * RAD);
  return [-h * Math.sin(bearing * RAD), -h * Math.cos(bearing * RAD), dist * Math.sin(pitch * RAD)];
}
/** The link numbers of a camera at offset (dx, dy, dz) from the ground at app point x, z. */
export function viewOf(x, z, dx, dy, dz) {
  const dist = Math.hypot(dx, dy, dz);
  return [x, z, dist, Math.asin(dz / dist) / RAD, (Math.atan2(-dx, -dy) / RAD + 360) % 360].map((n) => Math.round(n * 10) / 10);
}

/** Height of the land at x, y. heights: half floats, two per 4 m cell, 1000 x 1000 cells, row 0 north. */
export function groundAt(heights) {
  const cell = (m) => Math.max(0, Math.min(999, Math.floor((m + 2000) / 4)));
  return (x, y) => THREE.DataUtils.fromHalfFloat(heights[(cell(-y) * 1000 + cell(x)) * 2]);
}

export function makeOrbit(camera, el, heights) {
  const ground = groundAt(heights);
  const map = new MapControls(camera, el), dir = new THREE.Vector3(), p = new THREE.Vector3();
  map.maxPolarAngle = Math.PI * 0.47;
  map.enabled = false;
  let timer;
  function link() {
    const { x, y } = map.target;
    p.copy(camera.position).sub(map.target).setZ(camera.position.z - ground(x, y));
    history.replaceState(null, "", `#cam=${viewOf(...toApp(x, y), ...p).join(",")}`);
  }
  map.addEventListener("end", () => {
    clearTimeout(timer);
    timer = setTimeout(() => map.enabled && link(), 300);
  });
  return {
    get on() { return map.enabled; },
    off() {
      if (map.enabled) history.replaceState(null, "", location.pathname + location.search); // the link no longer tells the view
      map.enabled = false;
    },
    view([x, z, ...rest] = OPENING) {
      const [cx, cy] = toCity(x, z);
      map.enabled = true;
      map.target.set(cx, cy, ground(cx, cy));
      camera.position.copy(map.target).add(p.set(...offset(...rest)));
      map.update();
    },
    /** Orbit what the free camera looks at: where its view meets the ground, else the ground 300 m ahead. */
    take() {
      camera.getWorldDirection(dir);
      let d = 1;
      do p.copy(camera.position).addScaledVector(dir, (d += 2)); while (d < 4000 && p.z > ground(p.x, p.y));
      if (d >= 4000) p.copy(camera.position).addScaledVector(dir.setZ(0).normalize(), 300);
      map.enabled = true;
      map.target.set(p.x, p.y, ground(p.x, p.y));
      map.update();
      link();
    },
  };
}
