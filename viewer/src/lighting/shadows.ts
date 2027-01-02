// The sun's shadow fit: one square over the whole campus, or (high quality) the ground in view, which puts the same shadow map texels on a much
// smaller area so shadows are sharp up close.
import * as THREE from "three";
import { pixelRay } from "../camera/flat.ts";
import type { nearShadow } from "./nearShadow.ts";

/** ms the camera must rest before the shadows are fitted closely to the view. */
const REST = 250;
/** In motion the square is this much larger than the view, so a pan draws the shadow map once in a while, not every frame; drawn again once it
 *  is `loose` times too large (zooming in), and at most every `ms`. Waiting for the camera to rest showed: all shadows turned coarse as it moved off and sharp a moment after it stopped. */
const MOTION = { room: 1.35, loose: 2.7, ms: 120 };
/** m added round the seen ground: roofs at the view's edges stand off it, and the view's own shadows come from just outside it. */
const MARGIN = 40;
/** m a shadow's edge is blurred over, whatever the zoom, so a refit does not change how soft shadows look; in texels, what five taps can hide. */
const SOFT = { m: 0.6, min: 1.2, max: 3.5 };

/** An eye this near the ground (m) looks to the horizon, which no square covers sharply: one of half-size r, ahead of it, does what is near;
 *  kept until the eye is `keep` m off it. Where shadows are not sharp, its bias is a share of the one that suits the whole campus's texels. */
const WALK = { height: 15, r: 110, ahead: 60, keep: 25, bias: 0.3 };

/** A shadow square: half-size r around x, y, z. */
export interface Fit { x: number; y: number; z: number; r: number }

const ray = new THREE.Ray();
/** Square round the ground (plane y = gy) the camera sees; null when the view reaches the horizon or the camera is below the plane. */
export function viewFit(camera: THREE.Camera, gy: number): Fit | null {
  const hits: number[][] = [];
  for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
    const { origin: o, direction: d } = pixelRay(camera, x, y, ray), t = (gy - o.y) / d.y;
    if (!(t > 0)) return null;
    hits.push([o.x + d.x * t, o.z + d.z * t]);
  }
  const xs = hits.map((h) => h[0]), zs = hits.map((h) => h[1]);
  const cx = (Math.min(...xs) + Math.max(...xs)) / 2, cz = (Math.min(...zs) + Math.max(...zs)) / 2;
  return { x: cx, y: gy, z: cz, r: Math.max(...hits.map(([x, z]) => Math.hypot(x - cx, z - cz))) + MARGIN };
}

/** f with r rounded up to a power of √2 and the centre moved to whole texels of a size-texel map along the shadow camera's
 *  axes u, v: refits at a similar zoom then reuse the same texel grid, so shadow edges do not crawl between rests. */
export function snapFit(f: Fit, u: THREE.Vector3, v: THREE.Vector3, size: number): Fit {
  const r = 2 ** (Math.ceil(Math.log2(f.r) * 2) / 2), texel = (2 * r) / size;
  const c = new THREE.Vector3(f.x, f.y, f.z);
  const du = Math.round(c.dot(u) / texel) * texel - c.dot(u), dv = Math.round(c.dot(v) / texel) * texel - c.dot(v);
  c.addScaledVector(u, du).addScaledVector(v, dv);
  return { x: c.x, y: c.y, z: c.z, r };
}

/** Fits the sun's shadow camera (sun.target must be in the scene). groundY: ground height under a point, for the view fit. */
export function sunShadows(renderer: THREE.WebGLRenderer, sun: THREE.DirectionalLight, camera: THREE.Camera, groundY: (x: number, z: number) => number) {
  const dir = sun.position.clone().normalize();
  // the shadow camera's x and y axes, as Object3D.lookAt builds them from the light's direction and +y up
  const u = new THREE.Vector3(), v = new THREE.Vector3();
  const axes = () => (u.set(0, 1, 0).cross(dir).normalize(), v.copy(dir).cross(u));
  axes();
  let whole: Fit = { x: 0, y: 0, z: 0, r: 1000 }, cur: Fit = { ...whole, r: 0 };
  const seen = new THREE.Matrix4(), vp = new THREE.Matrix4();
  let moved = 0, drawn = 0, fine = false, size = 0, resting = false;
  const { bias, radius } = sun.shadow, look = new THREE.Vector3();
  /** The finer square round a walker, once finer() has it. */
  let by: ReturnType<typeof nearShadow> | undefined;

  /** Put the shadow camera on f; the depth range stays the campus fit's, so casters and the bias in metres do not change. */
  function apply(f: Fit) {
    if (f.x === cur.x && f.y === cur.y && f.z === cur.z && f.r === cur.r) return false;
    cur = f;
    const texel = (2 * f.r) / sun.shadow.mapSize.x; // m
    sun.shadow.radius = fine ? Math.min(SOFT.max, Math.max(SOFT.min, SOFT.m / texel)) : radius;
    sun.shadow.bias = fine ? -(0.05 + 0.8 * texel) / (whole.r * 4) : bias * (f.r <= WALK.r * 2 ? WALK.bias : 1); // a texel or so: a shadow starts where its wall stands
    sun.target.position.set(f.x, f.y, f.z);
    sun.position.copy(dir).multiplyScalar(whole.r * 2).add(sun.target.position);
    Object.assign(sun.shadow.camera, { left: -f.r, right: f.r, top: f.r, bottom: -f.r, near: 1, far: whole.r * 4 });
    sun.shadow.camera.updateProjectionMatrix();
    renderer.shadowMap.needsUpdate = true;
    return true;
  }
  /** The view's snapped fit with `room` round it, or null where only the campus fit covers the view. */
  function view(room = 1) {
    const f = viewFit(camera, groundY(camera.position.x, camera.position.z));
    const s = f && snapFit({ ...f, r: f.r * room }, u, v, sun.shadow.mapSize.x);
    return s && s.r < whole.r ? s : null;
  }
  /** The square for an eye near the ground, or null. */
  function walk(): Fit | null {
    const { x, z, y } = camera.position, gy = groundY(x, z);
    if (y - gy > WALK.height) return null;
    camera.getWorldDirection(look).setY(0).normalize().multiplyScalar(WALK.ahead).add(camera.position);
    const f = snapFit({ x: look.x, y: gy, z: look.z, r: WALK.r }, u, v, sun.shadow.mapSize.x);
    return f.r === cur.r && Math.hypot(f.x - cur.x, f.z - cur.z) < WALK.keep ? cur : f;
  }
  /** The big square moved to what the camera sees now: true when it must be drawn again. */
  function fitted(now: number, sharp: boolean, close: boolean) {
    if (sharp !== fine || size !== sun.shadow.mapSize.x) (fine = sharp), (size = sun.shadow.mapSize.x), (cur = { ...cur, r: 0 }); // apply() again, as it depends on both
    camera.updateMatrixWorld();
    vp.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    if (!vp.equals(seen)) (seen.copy(vp), (moved = now));
    const near = close && walk();
    if (near) return apply(near);
    const want = (sharp && view()) || whole;
    // keep the fit while it still covers the view: moving, whatever its size, and at rest unless a new one is clearly sharper
    const covered = Math.hypot(want.x - cur.x, want.z - cur.z) + want.r <= cur.r;
    if (now - moved >= REST) return !(covered && cur.r < want.r * 1.9) && apply(want);
    if (cur.r && (now - drawn < MOTION.ms || (covered && cur.r < want.r * MOTION.loose))) return false; // no r: the sun turned, or the map has another size
    drawn = now;
    return apply((sharp && view(MOTION.room)) || whole);
  }
  return {
    /** Fit a square of half-size r round the origin: the campus. */
    fit(r: number) {
      whole = { x: 0, y: 0, z: 0, r };
      cur = { ...whole, r: 0 }; // the depth range changed: reapply even an equal square
      apply(whole);
    },
    /** Move the sun to direction d (unit, towards it): the next frame refits and re-renders the shadow map. */
    aim(d: THREE.Vector3) {
      dir.copy(d);
      axes();
      cur = { ...cur, r: 0 };
      by?.turned();
    },
    /** Before each frame, `on`: the map is flat (camera/flat.ts) or Shadows is off, so it has none and so their map is not drawn, whoever asked; it is, again, for the first frame after. */
    rest(on: boolean) {
      if (on) renderer.shadowMap.needsUpdate = false;
      else if (resting) renderer.shadowMap.needsUpdate = true;
      sun.shadow.intensity = +!on; // what still receives them (the C-Train's bed) would show the last ones
      resting = on;
    },
    /** Fetch what frame() needs for its finer square. */
    finer: () => import("./nearShadow.ts").then((m) => void (by ??= m.nearShadow(renderer, sun))),
    /** Call every frame; sharp: soft edges, fitted to the view once the camera rests; close: fit to what is near an eye near the ground;
     *  finer: with the finer square round it (nearShadow.ts). True when a shadow map must re-render. */
    frame(now: number, sharp: boolean, close: boolean, finer: boolean) {
      by?.set(finer);
      const asked = renderer.shadowMap.needsUpdate, refit = fitted(now, sharp, close), { x, y, z } = camera.position;
      return by?.frame(cur, u, v, dir, whole.r * 2, camera, finer ? groundY(x, z) : y, refit && !asked) || refit;
    },
  };
}
