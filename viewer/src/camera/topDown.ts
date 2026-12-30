// 2D map: the map camera looks straight down and two fingers twist it, like a phone map; 3D tilts as before.
// The compass: back to north up, or the map turning with the phone (heading up).
import * as THREE from "three";
import type { MapControls } from "three/addons/controls/MapControls.js";
import { steady, watchHeading } from "../map/location/heading.ts";
import { drawnFlat, flat, flatten, isFlat } from "./flat.ts";
import { ui } from "../ui/store.ts";

const KEY = "campusfinder.topDown";
/** 2D polar angle: a hair off vertical, so the azimuth still sets which way is up. */
const TOP = 1e-4;
/** look()'s 3D pitch, from the vertical: up 0.9, back 0.7 (offset below). */
const LOOK = Math.atan2(0.7, 0.9);
const MS = 400;
const DEG = Math.PI / 180;
/** Heading up waits this long for a first compass reading before giving up (laptops have none). */
const NO_COMPASS_MS = 3000;
/** Heading up: ms between two directions taken from the compass, and the time constant the map follows them with. */
const FRAME_MS = 16, FOLLOW_MS = 80;
/** 2D looks flat (camera/flat.ts) within this of straight down, eased out by here: under 3D's lowest tilt, 10 degrees. */
const FLAT = 8 * DEG;
/** The map counts as turned past this, until it is back within half a degree of north: in between, a phone's compass button neither comes nor goes. */
const TURNED = 2 * DEG;

/** Shortest turn from angle a to b, radians, in -pi..pi. */
const turn = (a: number, b: number) => ((((b - a + Math.PI) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)) - Math.PI;
/** Map camera azimuth (MapControls, about +y from +z) that puts compass bearing `deg` at the top of the screen. */
const azimuthFor = (deg: number) => -deg * DEG;

/** `phone`: 2D until the user picks: it draws less, for the battery. */
export function topDown(camera: THREE.PerspectiveCamera, controls: MapControls, el: HTMLElement, phone: boolean) {
  const tilt = controls.maxPolarAngle; // 3D: as low as stage.ts lets the camera sink
  /** 3D pitch to go back to from 2D. */
  let tilted = LOOK;
  const s = new THREE.Spherical(), off = new THREE.Vector3(), fwd = new THREE.Vector3();
  let tween: { t0: number; phi: [number, number]; th: [number, number] } | null = null;
  /** Heading up: the azimuth last set from the compass and the one it is on its way to, when the last reading came, and whether to ease to the next. */
  let headingTh = 0, aim = 0, headingAt = 0, easeNext = false;

  function limits() {
    const flat = ui.get().topDown;
    controls.minPolarAngle = flat ? TOP : 0;
    controls.maxPolarAngle = flat ? TOP : tilt;
    // 2D: two fingers pinch and pan, and twist (below) instead of MapControls' tilt and turn
    controls.touches.TWO = flat ? THREE.TOUCH.DOLLY_PAN : THREE.TOUCH.DOLLY_ROTATE;
    // MapControls' mouse pan raycasts as if the projection were perspective, so the flat view (camera/flat.ts) crawls; screen space pans by distance
    controls.screenSpacePanning = flat;
    controls.zoomToCursor = !flat;
  }
  /** Camera at polar angle phi and azimuth th about the target, at the same distance. */
  function place(phi: number, th: number) {
    s.setFromVector3(off.subVectors(camera.position, controls.target));
    s.phi = phi;
    s.theta = th;
    camera.position.copy(controls.target).add(off.setFromSpherical(s));
    controls.update();
  }
  function ease(phi: number, th: number) {
    const a = controls.getPolarAngle(), b = controls.getAzimuthalAngle();
    const start = !tween;
    tween = { t0: performance.now(), phi: [a, phi], th: [b, b + turn(b, th)] };
    controls.minPolarAngle = 0; // free to pass between 2D and 3D while it moves
    controls.maxPolarAngle = tilt;
    if (start) requestAnimationFrame(step);
  }
  function step() {
    if (!tween) return;
    if (!controls.enabled) { tween = null; limits(); return; }
    const t = Math.min(1, (performance.now() - tween.t0) / MS), e = t * t * (3 - 2 * t); // smoothstep
    const { phi, th } = tween;
    place(phi[0] + (phi[1] - phi[0]) * e, th[0] + (th[1] - th[0]) * e);
    if (t < 1) return void requestAnimationFrame(step);
    tween = null;
    limits();
    controls.update();
  }

  /** Heading up: a frame on the way to `aim`, until it is there. */
  let last = 0, following = false;
  function follow(now: number) {
    if (!ui.get().headingUp || !controls.enabled) return void (following = false);
    const th = controls.getAzimuthalAngle(), left = turn(th, aim);
    if (!tween) {
      if (Math.abs(left) < DEG / 10) return void (following = false);
      place(controls.getPolarAngle(), (headingTh = th + left * (1 - Math.exp(-THREE.MathUtils.clamp(now - last, 0, 100) / FOLLOW_MS))));
    }
    last = now;
    requestAnimationFrame(follow);
  }
  const calm = steady((deg) => {
    aim = azimuthFor(deg);
    if (easeNext) return (easeNext = false), ease(controls.getPolarAngle(), (headingTh = aim));
    if (following) return;
    following = true;
    last = performance.now();
    requestAnimationFrame(follow);
  }, FRAME_MS);
  function onHeading(deg: number) {
    headingAt = performance.now();
    if (ui.get().headingUp && controls.enabled) calm.read(deg);
    else calm.reset();
  }

  /** The compass needle element (LocateMe.tsx) and the last azimuth written to it; updated once per frame in project() so
   *  two-finger pointermoves do not dirty DOM styles between OrbitControls' clientHeight reads. Tells the overlay when the map
   *  starts or stops being turned, not each angle. */
  let needle: SVGElement | null = null, drawnNorth = NaN;
  function drawNorth() {
    const th = controls.getAzimuthalAngle();
    if (th === drawnNorth) return;
    drawnNorth = th;
    if (needle) needle.style.transform = `rotate(${th}rad)`;
    const was = ui.get().turned, turned = Math.abs(th) > (was ? DEG / 2 : TURNED);
    if (turned !== was) ui.set({ turned });
  }

  /** The user turning the map ends heading up. */
  function changed() {
    if (ui.get().headingUp && !tween && !easeNext && Math.abs(turn(controls.getAzimuthalAngle(), headingTh)) > 2 * DEG) ui.set({ headingUp: false });
  }
  controls.addEventListener("change", changed);
  controls.addEventListener("start", () => tween && ((tween = null), limits())); // the user takes over

  // 2D twist: the angle between two touches turns the map with them
  const touches = new Map<number, [number, number]>();
  let angle: number | null = null;
  /** Where a one-finger drag starts. */
  let from: [number, number] = [0, 0];
  const between = () => {
    const [a, b] = [...touches.values()];
    return Math.atan2(b[1] - a[1], b[0] - a[0]);
  };
  el.addEventListener("pointerdown", (e) => {
    if (e.pointerType !== "touch") return;
    // MapControls captures only the first finger: another one's lift is lost with the tag it came down on, and one finger then turns the map as two
    el.setPointerCapture(e.pointerId);
    touches.set(e.pointerId, (from = [e.clientX, e.clientY]));
    angle = touches.size === 2 ? between() : null;
  });
  el.addEventListener("pointermove", (e) => {
    if (!touches.has(e.pointerId)) return;
    touches.set(e.pointerId, [e.clientX, e.clientY]);
    // a one-finger drag (past a tap's 4 px, as in cameraModes.ts) ends heading up, or the map turns under the finger
    if (touches.size === 1 && ui.get().headingUp && controls.enabled && Math.hypot(e.clientX - from[0], e.clientY - from[1]) > 4) ui.set({ headingUp: false });
    if (angle === null || !ui.get().topDown || !controls.enabled) return;
    const a = between();
    // fingers turning clockwise on screen turn the map with them: the bearing at the top goes down, the azimuth up
    place(controls.getPolarAngle(), controls.getAzimuthalAngle() + turn(angle, a));
    angle = a;
  });
  for (const t of ["pointerup", "pointercancel"]) el.addEventListener(t, (e) => {
    touches.delete((e as PointerEvent).pointerId);
    angle = null;
    [from = from] = touches.values(); // the finger left over drags from where it is
  });

  /** What the user picked, now or on an earlier visit; null: never. */
  let picked: string | null = null;
  try {
    picked = localStorage.getItem(KEY);
  } catch {} // storage blocked: as if never picked
  ui.set({ topDown: picked ? picked === "1" : phone, headingUp: false });
  limits();

  /** Turn the map with the phone (from a tap: iOS asks), until the user drags or turns it or no compass reading comes. */
  function withPhone() {
    const asked = performance.now();
    easeNext = true;
    calm.reset();
    ui.set({ headingUp: true });
    watchHeading(onHeading);
    setTimeout(() => headingAt < asked && ui.get().headingUp && ((easeNext = false), ui.set({ headingUp: false })), NO_COMPASS_MS);
  }

  return {
    withPhone,
    /** Before each frame: 2D, and easing into or out of it, looks flat near straight down; walk view tilts out of it.
     *  `bare`: the graphics are the bare map, which 2D draws flat too. */
    project(bare = false) {
      const down = -camera.getWorldDirection(fwd).y, a = Math.min(1, Math.acos(Math.min(1, down)) / FLAT);
      flat.t = ui.get().topDown || tween ? 1 - a * a * (3 - 2 * a) : 0;
      const following = ui.get().walk?.view === "follow";
      drawnFlat.value = isFlat(bare, controls.enabled || following, flat.t);
      if (flat.t) flat.d = (camera.position.y - (following ? flat.walker : controls.target.y)) / down; // along the view to the height looked at
      camera.updateProjectionMatrix();
      flatten(camera);
      drawNorth();
    },
    /** Bind the compass needle element (LocateMe.tsx) so only its own transform updates, never a root CSS variable. */
    setNeedle(el: SVGElement | null) {
      needle = el;
      drawnNorth = NaN;
      drawNorth();
    },
    /** Where look() puts the camera from the spot it frames, `tilt` from the vertical: 2D straight above, and 2D or heading up keep the map's turn. */
    offset(size: number, tilt = LOOK) {
      const { topDown: flat, headingUp } = ui.get();
      return new THREE.Vector3().setFromSphericalCoords(Math.hypot(0.9, 0.7) * size, flat ? TOP : tilt, flat || headingUp ? controls.getAzimuthalAngle() : 0);
    },
    /** The 2D / 3D button: eases between straight down and the last 3D tilt, and is remembered. */
    setTopDown(on: boolean) {
      if (on === ui.get().topDown) return;
      if (on && !tween) tilted = Math.max(controls.getPolarAngle(), 10 * DEG);
      ui.set({ topDown: on });
      picked = on ? "1" : "0";
      try {
        localStorage.setItem(KEY, picked);
      } catch {} // storage blocked: it works, just not remembered
      if (!controls.enabled) return limits(); // walk, follow or drone view: the map camera takes it when it comes back
      ease(on ? TOP : tilted, controls.getAzimuthalAngle());
    },
    /** A link opens 2D or 3D, not remembered. `asked`: by name (?map), over the user's own pick too; else (a tilted #cam) only over the start. */
    open(flat: boolean, asked: boolean) {
      if (picked && !asked) return;
      tween = null;
      ui.set({ topDown: flat });
      limits();
    },
    /** The compass button: turned or heading up, back to north up; north up, the map turns with the phone. */
    compass() {
      if (ui.get().headingUp || Math.abs(turn(controls.getAzimuthalAngle(), 0)) > DEG / 2) {
        ui.set({ headingUp: false });
        return ease(controls.getPolarAngle(), 0);
      }
      withPhone();
    },
  };
}
