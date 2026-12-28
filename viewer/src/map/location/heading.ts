// Compass heading for the you-are-here arrow: which way the phone faces, in degrees clockwise from true north,
// and the arrow's on-screen rotation for that heading.
import * as THREE from "three";
import { sensor } from "./sensors.ts";

/** Magnetic declination at the main campus, degrees east (NOAA WMM, about 13.5 in 2026, shrinking ~0.2 a year).
 * shortcut: one constant, recheck it every few years. */
const DECLINATION = 13.5;

type Ev = Pick<DeviceOrientationEvent, "alpha" | "absolute"> & { webkitCompassHeading?: number };
/** A compass event as the browser sent it, for the ?dev recorder; webkitCompassAccuracy: iOS, degrees. */
export type CompassEvent = DeviceOrientationEvent & Ev & { webkitCompassAccuracy?: number };

/** Heading of the top of the screen, true north, from a device orientation event; null when it has no compass heading.
 * screenAngle: screen.orientation.angle, 90 when the phone is turned counter-clockwise to landscape. */
export function headingOf(e: Ev, screenAngle: number): number | null {
  // iOS: webkitCompassHeading is the device top's magnetic heading; Android Chrome: absolute alpha, counter-clockwise from magnetic north
  const top = e.webkitCompassHeading != null ? e.webkitCompassHeading : e.absolute && e.alpha != null ? 360 - e.alpha : null;
  return top === null ? null : (((top + screenAngle + DECLINATION) % 360) + 360) % 360;
}

const a = new THREE.Vector3(), b = new THREE.Vector3();
/** Sprite rotation (radians, counter-clockwise) that turns an up-pointing arrow at `at` towards `deg` on the ground. */
export function screenRotation(camera: THREE.Camera, at: THREE.Vector3, deg: number) {
  const r = THREE.MathUtils.degToRad(deg);
  a.copy(at).project(camera);
  b.set(at.x + Math.sin(r), at.y, at.z - Math.cos(r)).project(camera); // world x east, z south
  const aspect = (camera as THREE.PerspectiveCamera).aspect ?? 1;
  return Math.atan2(-(b.x - a.x) * aspect, b.y - a.y);
}

/** Keeps a sprite with no size attenuation at `size` (of the view height at fov 45), from its onBeforeRender: three does so only in a perspective
 *  view, and on the flat 2D map (camera/flat.ts) would draw it that many metres wide, too small to see. */
export function sizeSprite(s: THREE.Sprite, camera: THREE.Camera, size: number) {
  const e = camera.projectionMatrix.elements;
  s.scale.setScalar(e[11] === -1 ? size : size * (e[11] * s.getWorldPosition(a).applyMatrix4(camera.matrixWorldInverse).z + e[15]));
  s.updateMatrixWorld();
}

/** Degrees between two headings. */
const apart = (a: number, b: number) => Math.abs(((a - b + 540) % 360) - 180);
/** Degrees a compass wobbles in a hand held still, at most: less than this is no turn. */
const WOBBLE = 5;
/** ms without that much of a change: the turn is over. */
const SETTLED = 1000;

/** Compass readings without the wobble, as each heading passed on redraws the whole map: nothing while the phone is held still; from a real turn
 *  on the newest reading at most every `gap` ms, until the turn is over, so the last one passed on is where the phone ended up. */
export function steady(on: (deg: number) => void, gap: number) {
  let shown: number | null = null, latest = 0, shownAt = 0;
  /** The turn under way: the reading that last showed it going on, and when. */
  let turn: { deg: number; at: number } | null = null, timer: ReturnType<typeof setTimeout> | undefined;
  const show = () => ((shown = latest), (shownAt = performance.now()), on(latest));
  function tick() {
    if (apart(latest, shown!) >= 1) show();
    if (performance.now() - turn!.at < SETTLED) timer = setTimeout(tick, gap);
    else turn = null;
  }
  return {
    read(deg: number) {
      latest = deg;
      if (shown === null) return show();
      if (apart(deg, turn?.deg ?? shown) < WOBBLE) return;
      const now = performance.now(), begins = !turn;
      turn = { deg, at: now };
      if (begins) timer = setTimeout(tick, Math.max(0, gap - (now - shownAt)));
    },
    /** The next reading is passed on whatever it is. */
    reset: () => (clearTimeout(timer), (shown = turn = null)),
  };
}

const listeners = new Set<(deg: number, e: CompassEvent) => void>();
const compass = sensor(() => {
  const f = (e: Event) => {
    const h = headingOf(e as CompassEvent, screen.orientation?.angle ?? 0);
    if (h !== null) for (const l of listeners) l(h, e as CompassEvent);
  };
  const types = ["deviceorientation", "deviceorientationabsolute"];
  for (const t of types) addEventListener(t, f);
  return () => types.forEach((t) => removeEventListener(t, f));
});
/** iOS is asking for permission: one question, though a tap starts more than one listener. */
let asking: Promise<void> | null = null;
/** What a tap on Locate me does: centre on you, then turn the map with the phone, then back to north. */
export const locateTap = (centred: boolean, headingUp: boolean) => (!centred ? "centre" : headingUp ? "north" : "turn");

/** Start compass updates (call from a tap: iOS asks for permission) and send them to `on` too. Laptops send none. */
export function watchHeading(on: (deg: number, e: CompassEvent) => void) {
  listeners.add(on);
  if (compass.started() || typeof DeviceOrientationEvent === "undefined") return;
  const D = DeviceOrientationEvent as unknown as { requestPermission?: () => Promise<string> };
  if (!D.requestPermission) return compass.start();
  asking ??= D.requestPermission().then((s) => void (s === "granted" && compass.start()), () => {}).finally(() => (asking = null));
}
